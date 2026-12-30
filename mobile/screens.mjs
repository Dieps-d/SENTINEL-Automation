// Page object layer. "~name" finds an element by accessibility id on Android and iOS.
const APP = 'com.saucelabs.mydemoapp.rn';
const el = (name) => $(`~${name}`);

// Scrolls until the element is on screen (Android only)
const scrollTo = (name) => driver.isAndroid
  ? $(`android=new UiScrollable(new UiSelector().scrollable(true)).scrollIntoView(new UiSelector().description("${name}"))`)
  : el(name);

export async function textOf(name) {
  await el(name).waitForDisplayed();
  const parts = await $$(`//*[@content-desc="${name}"]/descendant-or-self::android.widget.TextView`);
  const texts = [];
  for (const part of parts) texts.push(await part.getText());
  return texts.join(' ').trim();
}

export async function freshApp() {
  await driver.execute('mobile: clearApp', { appId: APP });
  await driver.activateApp(APP);
  await el('products screen').waitForDisplayed({ timeout: 30000 });
}

export const catalog = {
  screen: () => el('products screen'),
  items: () => $$('~store item'),
  openFirstProduct: async () => {
   await $$('~store item')[0].click();
    await el('product screen').waitForDisplayed();
  },
  sortBy: async (option) => {
    await el('sort button').click();
    await $(`android=new UiSelector().text("${option}")`).click();
  },
  prices: async () => {
    const prices = [];
    for (const item of await $$('~store item price')) {
      prices.push(Number((await item.getText()).replace('$', '')));
    }
    return prices;
  },
};

export const product = {
  screen: () => el('product screen'),
  addToCart: async () => (await scrollTo('Add To Cart button')).click(),
  addOne: async () => (await scrollTo('counter plus button')).click(),
  amount: () => textOf('counter amount'),
};

export const cart = {
  badge: () => textOf('cart badge'),
  open: () => el('cart badge').click(),
  row: () => el('product row'),
  removeItem: () => el('remove item').click(),
  goShopping: () => el('Go Shopping button'),
};

export const login = {
  open: async () => {
    await el('open menu').click();
    await (await scrollTo('menu item log in')).click();
    await el('login screen').waitForDisplayed();
  },
  submit: async (username, password) => {
    if (username) await el('Username input field').setValue(username);
    if (password) await el('Password input field').setValue(password);
    if (await driver.isKeyboardShown()) await driver.hideKeyboard();
    await (await scrollTo('Login button')).click();
  },
success: () => el('products screen'),
  error: () => textOf('generic-error-message'),
  usernameError: () => textOf('Username-error-message'),
};
