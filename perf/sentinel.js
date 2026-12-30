// URG performance tests. Run with: k6 run -e PROFILE=smoke sentinel.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';

const BASE = __ENV.BASE_URL || 'http://localhost:3000';
const PROFILE = __ENV.PROFILE || 'smoke';

// Workload model: 12,000 visitors x 18% in the peak hour = 2,160 sessions per hour.
// 2,160 x 5.5 minutes / 60 = 198, so about 200 concurrent users.
const PROFILES = {
  smoke:  { think: 0.05, users: 5,   stages: [['1m', 5]] },
  load:   { think: 1,    users: 200, stages: [['3m', 200], ['10m', 200], ['1m', 0]] },
  stress: { think: 0.1,  users: 800, stages: [['2m', 100], ['2m', 200], ['2m', 400], ['2m', 600], ['2m', 800], ['2m', 0]] },
  spike:  { think: 1,    users: 400, stages: [['1m', 20], ['2m', 20], ['60s', 400], ['2m', 400], ['30s', 20], ['5m', 20]] },
  soak:   { think: 1,    users: 120, stages: [['5m', 120], ['2h', 120], ['2m', 0]] },
  trial:  {think: 0.1,users: 20,stages: [['1m', 20],['2m', 20],['1m', 0] ]},
};
const profile = PROFILES[PROFILE];
if (!profile) throw new Error(`Unknown PROFILE: ${PROFILE}`);
const SESSION_SECONDS = 330 * profile.think;

export const options = {
  setupTimeout: '10m',
  scenarios: {
    shoppers: {
      executor: 'ramping-vus',
      startVUs: PROFILE === 'smoke' ? 5 : 0,
      stages: profile.stages.map(([duration, target]) => ({ duration, target })),
    },
  },
  thresholds: {
    'http_req_duration{type:search}': ['p(95)<800'],  // NFR-01
    'http_req_duration{type:txn}': ['p(95)<1500'],    // NFR-02
    'http_req_failed{type:txn}': ['rate<0.01'],       // NFR-02
    'http_req_failed{type:search}': ['rate<0.01'],
  },
};

const params = (type, name, token) => ({
  tags: { type, name },
  headers: Object.assign(
    { 'Content-Type': 'application/json' },
    token ? { Authorization: `Bearer ${token}` } : {},
  ),
});
const json = (value) => JSON.stringify(value);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const think = () => sleep((20 + Math.random() * 30) * profile.think);
const ok = (res, codes = [200]) => check(res, { 'status is expected': (r) => codes.includes(r.status) });

// Creates the pool of test users, each with an address and a card
export function setup() {
  const run = Date.now();
  const users = [];
  for (let i = 0; i < profile.users; i++) {
    const email = `perf${run}_${i}@test.com`;
    const password = `Pw!${run}`;
    const registration = http.post(`${BASE}/api/Users/`,json({email, password,passwordRepeat: password}),params('setup', 'register'));

if (registration.status !== 201) {
  throw new Error(
    `User registration failed: ${registration.status}`
  );
}
    const login = http.post(`${BASE}/rest/user/login`, json({ email, password }), params('setup', 'login'));
    if (login.status !== 200) {
  throw new Error(
    `Test user login failed: ${login.status}`
  );
}
    const token = login.json('authentication.token');
    const address = http.post(`${BASE}/api/Addresss/`, json({
      country: 'South Africa', fullName: 'Perf User', mobileNum: 200000000, zipCode: '2000',
      streetAddress: '1 Test Street', city: 'Johannesburg', state: 'Gauteng',
    }), params('setup', 'address', token));
    const card = http.post(`${BASE}/api/Cards/`, json({
      fullName: 'Perf User', cardNum: 4111111111111111, expMonth: '3', expYear: '2082',
    }), params('setup', 'card', token));
    users.push({ email, password, addressId: address.json('data.id'), cardId: card.json('data.id') });
  }
  // Only buy products that exist, have plenty of stock and have no per-user limit
  const listed = http.get(`${BASE}/api/Products`, params('setup', 'products')).json('data').map((p) => p.id);
  const stock = http.get(`${BASE}/api/Quantitys/`, params('setup', 'stock')).json('data');
  const products = stock
    .filter((s) => listed.includes(s.ProductId) && s.quantity > 20 && !s.limitPerUser)
    .map((s) => s.ProductId);
    if (products.length === 0) {
  throw new Error(
    'No suitable products available for performance testing'
  );
}

  return { users, products };

  
}

function browse(data) {
  ok(http.get(`${BASE}/rest/products/search?q=`, params('search', 'listing')));
  think();
  for (let i = 0; i < 3; i++) {
    ok(http.get(`${BASE}/api/Products/${pick(data.products)}`, params('search', 'product')));
    think();
  }
}

function search() {
  for (const term of ['apple', 'juice', pick(['banana', 'lemon', 'melon', 'shirt'])]) {
    ok(http.get(`${BASE}/rest/products/search?q=${term}`, params('search', 'search')));
    think();
  }
}

// Logs in, correlates the token and basket ID, and empties the basket
function signIn(user) {
  const res = http.post(`${BASE}/rest/user/login`,
    json({ email: user.email, password: user.password }), params('txn', 'login'));
  if (!ok(res)) return null;
  const token = res.json('authentication.token');
  const basketId = res.json('authentication.bid');
  const basket = http.get(`${BASE}/rest/basket/${basketId}`, params('txn', 'basket', token));
  if (ok(basket)) {
    for (const product of basket.json('data.Products')) {
      http.del(`${BASE}/api/BasketItems/${product.BasketItem.id}`, null, params('txn', 'remove item', token));
    }
  }
  return { token, basketId };
}

function addToBasket(data, session) {
  const body = json({ ProductId: pick(data.products), BasketId: `${session.basketId}`, quantity: 1 });
  return ok(http.post(`${BASE}/api/BasketItems/`, body, params('txn', 'add item', session.token)));
}

function basketJourney(data, user) {
  const session = signIn(user);
  if (!session) return;
  think();
  addToBasket(data, session);
  think();
  ok(http.get(`${BASE}/rest/basket/${session.basketId}`, params('txn', 'basket', session.token)));
}

function checkout(data, user) {
  const session = signIn(user);
  if (!session) return;
  think();
  if (!addToBasket(data, session)) return;
  think();
  ok(http.get(`${BASE}/api/Deliverys`, params('txn', 'delivery options', session.token)));
  think();
  const body = json({
    couponData: 'bnVsbA==',
    orderDetails: { paymentId: `${user.cardId}`, addressId: `${user.addressId}`, deliveryMethodId: '3' },
  });
  ok(http.post(`${BASE}/rest/basket/${session.basketId}/checkout`, body, params('txn', 'checkout', session.token)));
}

export default function (data) {
  const start = Date.now();
  const user = data.users[(exec.vu.idInTest - 1) % data.users.length];

  // Journey mix: browse 60%, search 20%, basket 12%, checkout 8%
  // The smoke test runs each journey in turn so that all four are checked
  const roll = PROFILE === 'smoke'
    ? [0, 0.7, 0.85, 0.95][exec.vu.iterationInScenario % 4]
    : Math.random();
  if (roll < 0.6) browse(data);
  else if (roll < 0.8) search();
  else if (roll < 0.92) basketJourney(data, user);
  else checkout(data, user);

  // Pacing: each session lasts about 5.5 minutes (shorter in smoke and stress)
  sleep(Math.max(1, SESSION_SECONDS - (Date.now() - start) / 1000));
}
