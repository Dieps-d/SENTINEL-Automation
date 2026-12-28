import {test,expect  } from '@playwright/test';


test.beforeEach(async ({ page }) => {

  await page.goto('http://localhost:3000');

  await page.getByRole('button', {
    name: 'Close Welcome Banner'
  }).click();

  await page.getByRole('button', {
    name: 'dismiss cookie message'
  }).click();

  // Open product search
  await page.locator('button').filter({
    has: page.locator('mat-icon', { hasText: 'search' })
  }).first().click();

});

//test existing product
test ('Test-235: verify product search returns matching results for an existing product', async({page})=>{

await page.getByRole('textbox').fill('apple');

await expect(
    page.getByText('Apple Juice (1000ml)')
  ).toBeVisible();

});

//test non existent product
test('Test-320: Verify product search return no product for a nonexistent product', async ({ page }) => {
  
await page.getByRole('textbox').fill('xyznonexistent987');

  await expect(
    page.locator('main article')
  ).toHaveCount(0);
});

//test case sensitivity
test('Tes-321:Search using Uppercase letters ', async ({ page }) => {

  await page.getByRole('textbox').fill('APPLE');

  await expect(
    page.getByText('Apple Juice (1000ml)')
  ).toBeVisible();

});

//test decriptive word
test('Test-323:Search using descriptive word', async ({ page }) => {

  await page.getByRole('textbox').fill('Delicious');

  await expect(
    page.getByText('Berry Juice (1000ml)')
  ).toBeVisible();

});