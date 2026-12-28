import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {

  await page.goto('http://localhost:3000');

  await page.getByRole('button', {
    name: 'Close Welcome Banner'
  }).click();

  await page.getByRole('button', {
    name: 'dismiss cookie message'
  }).click();

  await page.getByRole('button', {
    name: 'Account'
  }).click();

  await page.getByRole('menuitem', {
    name: 'Go to login page'
  }).click();

});


//Successful login

test('TES-181: Login with valid credentials', async ({ page }) => {

  const email = process.env.TEST_EMAIL;
  const password = process.env.TEST_PASSWORD;

  test.skip(
    !email || !password,
    'Registered test account credentials are required'
  );

  await page.locator('#email').fill(email!);

  await page.locator('#password').fill(password!);

  await page.locator('#loginButton').click();


await page.getByRole('button', {
  name: 'Show/hide account menu'
}).click();


await expect(
  page.getByRole('menuitem', {
    name: /Logout/i
  })
).toBeVisible();

});


// Incorrect password

test('TES-182: Reject login with incorrect password', async ({ page }) => {

  const email = process.env.TEST_EMAIL;

  test.skip(
    !email,
    'Registered test account email is required'
  );

  await page.locator('#email').fill(email!);

  await page.locator('#password').fill('IncorrectPassword123');

  await page.locator('#loginButton').click();

  await expect(
    page.getByText(/invalid email or password/i)
  ).toBeVisible();

});


//Unregistered email

test('TES-183: Reject login with unregistered email', async ({ page }) => {

  const email = `unknown${Date.now()}@example.com`;

  await page.locator('#email').fill(email);

  await page.locator('#password').fill('Test@12345');

  await page.locator('#loginButton').click();

  await expect(
    page.getByText(/invalid email or password/i)
  ).toBeVisible();

});