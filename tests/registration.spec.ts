import { test,expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {

  await page.goto('http://localhost:3000');

  await page.getByRole('button', {
    name: 'Close Welcome Banner'
  }).click();

  await page.getByRole('button', {
    name: 'dismiss cookie message'
  }).click();

  //go to registration page
  await page.getByRole('button', {
    name: 'Account'
  }).click();


  await page.getByRole('menuitem', {
  name: 'Go to login page'
}).click();

  await page.getByText('Not yet a customer?').click();

});

//4 charcater password length

test('Test-89:Reject password containing 4 characters', async ({ page }) => {

  await page.locator('#passwordControl').fill('Ab12');

  await page.locator('#repeatPasswordControl').fill('Ab12');

  await expect(
    page.locator('#passwordControl')
  ).toHaveValue('Ab12');

  await expect(
    page.locator('#registerButton')
  ).toBeDisabled();

});

//5 charcater password length

test('Test-165:Accept password containing 5 characters', async ({ page }) => {

  await page.locator('#passwordControl').fill('Ab123');

  await expect(
    page.locator('#passwordControl')
  ).toHaveValue('Ab123');

  await expect(
    page.locator('#passwordControl')
  ).not.toHaveClass(/mat-form-field-invalid/);

});

//40 charcater password length

test('Test-167:Accept password containing 40 characters', async ({ page }) => {

  const password = 'A'.repeat(40);

  await page.locator('#passwordControl').fill(password);

  await expect(
    page.locator('#passwordControl')
  ).toHaveValue(password);

});

//41 character password length

test('Test169:Reject password containing 41 characters', async ({ page }) => {

  const password = 'A'.repeat(41);

  await page.locator('#passwordControl').fill(password);

  await page.locator('#repeatPasswordControl').fill(password);

  await expect(
    page.locator('#registerButton')
  ).toBeDisabled();

});

//Successful registration with valid details
test('TES-72:Successful registration with valid details', async ({ page }) => {

  const email = `sentinel${Date.now()}@example.com`;//ensure email is unique
  const password = 'Test@12345';

 
  await page.locator('#emailControl').fill(email);

  await page.locator('#passwordControl').fill(password);

  await page.locator('#repeatPasswordControl').fill(password);

await page.getByRole('combobox', {
  name: 'Selection list for the security question'
}).click();

await page.getByRole('option').first().click();

  await page.getByRole('textbox', {
  name: 'Field for the answer to the security question'
}).fill('Sentinel123');

 
  await page.locator('#registerButton').click();

 
  await expect(page).toHaveURL(/login/);

});