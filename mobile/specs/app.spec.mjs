import { freshApp, catalog, product, cart, login } from '../screens.mjs';

// These are the demo logins that the app shows on its own login screen
const USER = 'bob@example.com';
const LOCKED = 'alice@example.com';
const PASSWORD = '10203040';

describe('My Demo App', () => {
  beforeEach(freshApp);

  it('MOB-01 shows products on launch', async () => {
    expect((await catalog.items()).length).toBeGreaterThan(0);
  });

  it('MOB-02 opens a product', async () => {
    await catalog.openFirstProduct();
    await expect(product.screen()).toBeDisplayed();
  });

  it('MOB-03 adds a product to the cart', async () => {
    await catalog.openFirstProduct();
    await product.addToCart();
    await browser.waitUntil(async () => (await cart.badge()) === '1');
  });

  it('MOB-04 increases the quantity', async () => {
    await catalog.openFirstProduct();
    await product.addOne();
    await browser.waitUntil(async () => (await product.amount()) === '2');
  });

  it('MOB-05 shows the added product in the cart', async () => {
    await catalog.openFirstProduct();
    await product.addToCart();
    await cart.open();
    await expect(cart.row()).toBeDisplayed();
  });

  it('MOB-06 removes a product from the cart', async () => {
    await catalog.openFirstProduct();
    await product.addToCart();
    await cart.open();
    await cart.removeItem();
    await expect(cart.goShopping()).toBeDisplayed();
  });

  it('MOB-07 logs in with a valid user', async () => {
    await login.open();
    await login.submit(USER, PASSWORD);
    await expect(login.success()).toBeDisplayed();
  });

  it('MOB-08 blocks a locked out user', async () => {
    await login.open();
    await login.submit(LOCKED, PASSWORD);
    await browser.waitUntil(async () => (await login.error()).includes('locked out'));
  });

  it('MOB-09 rejects a wrong password', async () => {
    await login.open();
    await login.submit(USER, 'wrongpassword');
    await browser.waitUntil(async () => (await login.error()).length > 0);
    await expect(login.success()).not.toBeDisplayed();
  });

  it('MOB-10 requires a username', async () => {
    await login.open();
    await login.submit('', PASSWORD);
    await browser.waitUntil(async () => (await login.usernameError()).includes('required'));
  });

  it('MOB-11 sorts products by price, lowest first', async () => {
    await catalog.sortBy('Price - Ascending');
    const prices = await catalog.prices();
    expect(prices).toEqual([...prices].sort((x, y) => x - y));
  });
});
