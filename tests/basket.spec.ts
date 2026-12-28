import { test, expect, Page } from '@playwright/test';

const PRODUCT = 'Apple Juice (1000ml)';

test.beforeEach(async ({ page }) => {

  await page.goto('http://localhost:3000');

  await page.getByRole('button', {
    name: 'Close Welcome Banner'
  }).click();

  await page.getByRole('button', {
    name: 'dismiss cookie message'
  }).click();

});


// Reusable function
// Add Apple Juice to the basket
async function addAppleJuice(page: Page) {

  const product = page.locator('mat-card').filter({
    hasText: 'Apple Juice (1000ml)'
  });

  await product.getByRole('button', {
    name: 'Add to Basket'
  }).click();

}

//reusable function
// Open the shopping basket
async function openBasket(page: Page) {

  await page.getByRole('button', {
    name: 'Show the shopping cart'
  }).click();

}
// Add product

test('TES-342: Add product to basket', async ({ page }) => {

  await addAppleJuice(page);
  await openBasket(page);

  const productRow = page.getByRole('row').filter({
    hasText: 'Apple Juice (1000ml)'
  });

  await expect(productRow).toBeVisible();

  await expect(
    productRow.getByRole('cell', { name: '1', exact: true })
  ).toBeVisible();

});


//  Remove product

test('TES-356: Remove product from basket', async ({ page }) => {

  await addAppleJuice(page);
  await openBasket(page);

  const productRow = page.getByRole('row').filter({
    hasText: 'Apple Juice (1000ml)'
  });

  await productRow.locator('button').filter({
    has: page.locator('svg[data-icon="trash-alt"]')
  }).click();

  await expect(productRow).toHaveCount(0);

});


//  Increase quantity

test('TES-357: Increase product quantity', async ({ page }) => {

  await addAppleJuice(page);
  await openBasket(page);

  const productRow = page.getByRole('row').filter({
    hasText: 'Apple Juice (1000ml)'
  });

  await productRow.locator('button').filter({
    has: page.locator('svg[data-icon="plus-square"]')
  }).click();

  await expect(
    productRow.getByRole('cell', { name: '2', exact: true })
  ).toBeVisible();

});



// Decrease quantity

test('TES-358: Decrease product quantity', async ({ page }) => {

  await addAppleJuice(page);
  await openBasket(page);

  const productRow = page.getByRole('row').filter({
    hasText: 'Apple Juice (1000ml)'
  });

  // Increase quantity from 1 to 2
  await productRow.locator('button').filter({
    has: page.locator('svg[data-icon="plus-square"]')
  }).click();

  await expect(
    productRow.getByRole('cell', { name: '2', exact: true })
  ).toBeVisible();

  // Decrease quantity from 2 to 1
  await productRow.locator('button').filter({
    has: page.locator('svg[data-icon="minus-square"]')
  }).click();

  await expect(
    productRow.getByRole('cell', { name: '1', exact: true })
  ).toBeVisible();

});