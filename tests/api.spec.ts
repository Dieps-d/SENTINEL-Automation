import { test, expect, APIRequestContext, APIResponse } from '@playwright/test';
import Ajv from 'ajv';

test.use({ baseURL: process.env.BASE_URL || 'http://localhost:3000' });

const ajv = new Ajv();

// JSON Schemas
const text = { type: 'string' };
const str = { type: 'string' };
const int = { type: 'integer' };
const obj = (properties: Record<string, object>) => ({
  type: 'object',
  required: Object.keys(properties),
  properties,
});
const wrapped = (data: object) => obj({ status: str, data });
const product = obj({ id: int, name: str, price: { type: 'number' } });
const created = wrapped(obj({ id: int, UserId: int }));

// Checks the status code and the schema of every response
async function check(res: APIResponse, codes: number[], schema: object = text) {
  expect.soft(codes, `Unexpected status ${res.status()}`).toContain(res.status());
  const body = schema === text ? await res.text() : await res.json();
  expect(ajv.validate(schema, body), ajv.errorsText()).toBe(true);
  return body;
}

type User = { email: string; password: string; token: string; basket: number };

async function newUser(request: APIRequestContext): Promise<User> {
  const id = `${Date.now()}${Math.floor(Math.random() * 10000)}`;
  const email = `api${id}@test.com`;
  const password = `Pw!${id}`;
  await request.post('/api/Users/', { data: { email, password, passwordRepeat: password } });
  const res = await request.post('/rest/user/login', { data: { email, password } });
  const { authentication } = await res.json();
  return { email, password, token: authentication.token, basket: authentication.bid };
}

const auth = (user: User) => ({ Authorization: `Bearer ${user.token}` });

const address = {
  country: 'South Africa', fullName: 'Test User', mobileNum: 200000000, zipCode: '2000',
  streetAddress: '1 Test Street', city: 'Johannesburg', state: 'Gauteng',
};
const card = (cardNum: number) => ({ fullName: 'Test User', cardNum, expMonth: '3', expYear: '2082' });

let a: User;
let b: User;

test.beforeAll(async ({ request }) => {
  a = await newUser(request);
  b = await newUser(request);
});

test('API-01 register a new user', async ({ request }) => {
  const email = `reg${Date.now()}@test.com`;
  const res = await request.post('/api/Users/', {
    data: { email, password: a.password, passwordRepeat: a.password },
  });
  await check(res, [201], wrapped(obj({ id: int, email: str, role: str })));
});

test('API-02 duplicate email is rejected', async ({ request }) => {
  const res = await request.post('/api/Users/', {
    data: { email: a.email, password: a.password, passwordRepeat: a.password },
  });
  await check(res, [400], obj({ message: str }));
});

test('API-03 login with valid details', async ({ request }) => {
  const res = await request.post('/rest/user/login', { data: { email: a.email, password: a.password } });
  await check(res, [200], obj({ authentication: obj({ token: str, bid: int, umail: str }) }));
});

test('API-04 wrong password is rejected', async ({ request }) => {
  const res = await request.post('/rest/user/login', { data: { email: a.email, password: 'wrong' } });
  await check(res, [401]);
});

test('API-05 search returns JSON with security header', async ({ request }) => {
  const res = await request.get('/rest/products/search?q=apple');
  await check(res, [200], wrapped({ type: 'array', items: product }));
  expect(res.headers()['content-type']).toContain('application/json');
  expect(res.headers()['x-content-type-options']).toBe('nosniff');
});

test('API-06 get one product', async ({ request }) => {
  await check(await request.get('/api/Products/1'), [200], wrapped(product));
});

test('API-07 unknown product returns 404', async ({ request }) => {
  await check(await request.get('/api/Products/999999'), [404], obj({ message: str }));
});

test('API-08 view own basket', async ({ request }) => {
  const res = await request.get(`/rest/basket/${a.basket}`, { headers: auth(a) });
  await check(res, [200], wrapped(obj({ id: int, Products: { type: 'array' } })));
});

test('API-09 basket without token is rejected', async ({ request }) => {
  await check(await request.get(`/rest/basket/${a.basket}`), [401]);
});

test('API-10 AUTHZ cannot view another basket', async ({ request }) => {
  await check(await request.get(`/rest/basket/${b.basket}`, { headers: auth(a) }), [401, 403]);
});

test('API-11 AUTHZ cannot add to another basket', async ({ request }) => {
  const res = await request.post('/api/BasketItems/', {
    headers: auth(a), data: { ProductId: 1, BasketId: `${b.basket}`, quantity: 1 },
  });
  await check(res, [401, 403]);
});

test('API-12 negative quantity is rejected', async ({ request }) => {
  const res = await request.post('/api/BasketItems/', {
    headers: auth(a), data: { ProductId: 6, BasketId: `${a.basket}`, quantity: -1 },
  });
  await check(res, [400]);
});

test('API-13 add an address', async ({ request }) => {
  const res = await request.post('/api/Addresss/', { headers: auth(a), data: address });
  await check(res, [201], created);
});

test('API-14 AUTHZ cannot view another address', async ({ request }) => {
  const made = await request.post('/api/Addresss/', { headers: auth(a), data: address });
  const { data } = await check(made, [201], created);
  const res = await request.get(`/api/Addresss/${data.id}`, { headers: auth(b) });
  await check(res, [400, 401, 403, 404]);
});

test('API-15 own card number is masked', async ({ request }) => {
  const made = await request.post('/api/Cards/', { headers: auth(a), data: card(4111111111111111) });
  const { data } = await check(made, [201], created);
  const res = await request.get(`/api/Cards/${data.id}`, { headers: auth(a) });
  const masked = { type: 'string', pattern: '^\\*{12}[0-9]{4}$' };
  await check(res, [200], wrapped(obj({ id: int, cardNum: masked })));
});

test('API-16 AUTHZ cannot view another card', async ({ request }) => {
  const made = await request.post('/api/Cards/', { headers: auth(a), data: card(4111111111111111) });
  const { data } = await check(made, [201], created);
  const res = await request.get(`/api/Cards/${data.id}`, { headers: auth(b) });
  await check(res, [400, 401, 403, 404]);
});

test('API-17 boundary: 15 digit card is rejected', async ({ request }) => {
  const res = await request.post('/api/Cards/', { headers: auth(a), data: card(411111111111111) });
  await check(res, [400]);
});

test('API-18 boundary: 17 digit card is rejected', async ({ request }) => {
  const res = await request.post('/api/Cards/', { headers: auth(a), data: card(41111111111111111) });
  await check(res, [400]);
});

test('API-19 card failing the Luhn check is rejected', async ({ request }) => {
  const res = await request.post('/api/Cards/', { headers: auth(a), data: card(4111111111111112) });
  await check(res, [400]);
});

test('API-20 wallet without token is rejected', async ({ request }) => {
  await check(await request.get('/rest/wallet/balance'), [401]);
});

test('API-21 token does not contain the password hash', async () => {
  const payload = JSON.parse(Buffer.from(a.token.split('.')[1], 'base64url').toString());
  expect(Object.keys(payload.data)).not.toContain('password');
});
