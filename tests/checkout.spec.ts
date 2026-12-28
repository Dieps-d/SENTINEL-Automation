import { test, expect, Page } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';
const PRODUCT = 'Apple Juice (1000ml)';

// =====================================================
// REUSABLE SETUP FUNCTIONS
// =====================================================

async function openJuiceShop(page: Page) {

  await page.goto('http://localhost:3000');

  await page.getByRole('button', {
    name: 'Close Welcome Banner'
  }).click();

  await page.getByRole('button', {
    name: 'dismiss cookie message'
  }).click();

}

async function login(page: Page) {

  const email = process.env.TEST_EMAIL;
  const password = process.env.TEST_PASSWORD;

  if (!email || !password) {
    throw new Error(
      'TEST_EMAIL and TEST_PASSWORD must be configured'
    );
  }

  // Navigate directly to the login page
  await page.goto('http://localhost:3000/#/login');

  // Enter valid credentials
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);

  // Submit login
  await page.locator('#loginButton').click();

  // Verify authentication succeeded
  await expect(
    page.getByRole('button', {
      name: 'Show/hide account menu'
    })
  ).toBeVisible();

  // Open account menu and verify Logout exists
  await page.getByRole('button', {
    name: 'Show/hide account menu'
  }).click();

  await expect(
    page.getByRole('menuitem', {
      name: 'Logout'
    })
  ).toBeVisible();

  // Close menu
  await page.keyboard.press('Escape');

}

async function addProduct(page: Page) {
  const product = page.getByRole('article').filter({
    hasText: PRODUCT
  });

  await product.getByRole('button', {
    name: 'Add to Basket'
  }).click();
}

async function openCheckout(page: Page) {
  await page.getByRole('button', {
    name: 'Show the shopping cart'
  }).click();

  await expect(
    page.getByRole('heading', {
      name: /Your Basket/i
    })
  ).toBeVisible();

  await page.getByRole('button', {
    name: /Checkout/i
  }).click();

  await expect(
    page.getByRole('heading', {
      name: 'Select an address'
    })
  ).toBeVisible();
}

async function selectAddress(page: Page) {
  const addressRow = page.getByRole('row').filter({
    hasText: 'Test User'
  });

  await addressRow.getByRole('radio').check();

  await page.getByRole('button', {
    name: /Continue/i
  }).click();
}

async function selectDelivery(page: Page) {
  await expect(
    page.getByRole('heading', {
      name: 'Choose a delivery speed'
    })
  ).toBeVisible();

  const deliveryRow = page.getByRole('row').filter({
    hasText: 'Standard Delivery'
  });

  await deliveryRow.getByRole('radio').check();

  await page.getByRole('button', {
    name: 'Proceed to delivery method selection'
  }).click();
}

async function openPayment(page: Page) {
  await openJuiceShop(page);
  await login(page);
  await addProduct(page);
  await openCheckout(page);
  await selectAddress(page);
  await selectDelivery(page);

  await expect(
    page.getByRole('heading', {
      name: 'My Payment Options'
    })
  ).toBeVisible();
}

async function openNewCard(page: Page) {
  const addCardButton = page.getByRole('button', {
    name: 'Add new card Add a credit or debit card'
  });

  if (await addCardButton.getAttribute('aria-expanded') !== 'true') {
    await addCardButton.click();
  }

  await expect(
    page.getByRole('spinbutton', {
      name: 'Card Number'
    })
  ).toBeVisible();
}

async function completeValidCardFields(
  page: Page,
  cardNumber: string
) {
  await page.getByRole('textbox', {
    name: 'Name',
    exact: true
  }).fill('Test User');

  await page.getByRole('spinbutton', {
    name: 'Card Number'
  }).fill(cardNumber);

  await page.getByRole('combobox', {
    name: 'Expiry Month'
  }).selectOption({ label: '2' });

  await page.getByRole('combobox', {
    name: 'Expiry Year'
  }).selectOption({ label: '2083' });
}

// =====================================================
// TES-375: MISSING REQUIRED ADDRESS
// =====================================================

test('TES-375: Reject address with missing required field',
  async ({ page }) => {

    await openJuiceShop(page);
    await login(page);
    await addProduct(page);
    await openCheckout(page);

    await page.getByRole('button', {
      name: /Add New Address/i
    }).click();

    await page.getByRole('textbox', {
      name: /^Name/i
    }).fill('Test User');

    await page.getByRole('textbox', {
      name: /^Country/i
    }).fill('South Africa');

    // Mobile Number may be a numeric input
    await page.getByRole('spinbutton', {
      name: /Mobile Number/i
    }).fill('0821234567');

    await page.getByRole('textbox', {
      name: /ZIP Code/i
    }).fill('2000');

    // Address intentionally left empty

    await page.getByRole('textbox', {
      name: /^City/i
    }).fill('Johannesburg');

    await expect(
      page.getByRole('button', {
        name: 'Submit'
      })
    ).toBeDisabled();

  }
);

// =====================================================
// TES-376: INVALID CARD NUMBER
// =====================================================

test('TES-376: Reject invalid payment card number',
  async ({ page }) => {

    await openPayment(page);
    await openNewCard(page);

    await completeValidCardFields(page, '1234');

    await expect(
      page.getByRole('button', {
        name: 'Submit'
      })
    ).toBeDisabled();

  }
);

// =====================================================
// TES-418: 15-DIGIT CARD NUMBER
// =====================================================

test('TES-418: Reject 15-digit card number',
  async ({ page }) => {

    await openPayment(page);
    await openNewCard(page);

    const cardNumber = '123456789012345';

    await completeValidCardFields(page, cardNumber);

    await expect(
      page.getByRole('spinbutton', {
        name: 'Card Number'
      })
    ).toHaveValue(cardNumber);

    await expect(
      page.getByRole('button', {
        name: 'Submit'
      })
    ).toBeDisabled();

  }
);

// =====================================================
// TES-419: 16-DIGIT CARD NUMBER
// =====================================================

test('TES-419: Accept 16-digit card number',
  async ({ page }) => {

    await openPayment(page);
    await openNewCard(page);

    const cardNumber = '4111111111111111';

    await completeValidCardFields(page, cardNumber);

    await expect(
      page.getByRole('spinbutton', {
        name: 'Card Number'
      })
    ).toHaveValue(cardNumber);

    await expect(
      page.getByRole('button', {
        name: 'Submit'
      })
    ).toBeEnabled();

  }
);

// =====================================================
// TES-420: 17-DIGIT CARD NUMBER
// =====================================================

test('TES-420: Reject 17-digit card number', async ({ page }) => {

  await openPayment(page);
  await openNewCard(page);

  await completeValidCardFields(
    page,
    '12345678901234567'
  );

  // Verify the invalid card cannot be submitted
  await expect(
    page.getByRole('button', {
      name: 'Submit'
    })
  ).toBeDisabled();

});

// =====================================================
// TES-377: EXPIRY YEAR VALIDATION
// =====================================================

test('TES-377: Verify upcoming expiry years are available',
  async ({ page }) => {

    await openPayment(page);
    await openNewCard(page);

    const expiryYear = page.getByRole('combobox', {
      name: 'Expiry Year'
    });

    await expect(expiryYear).toBeVisible();

    await expect(
      expiryYear.getByRole('option', {
        name: '2028'
      })
    ).toHaveCount(1);

  }
);

// =====================================================
// TES-374: SUCCESSFUL CHECKOUT FLOW
// =====================================================

test('TES-374: Successful checkout with valid details',
  async ({ page }) => {

    await openPayment(page);

    const savedCard = page.getByRole('row').filter({
      hasText: '1111'
    });

    await savedCard.getByRole('radio').check();

    await page.getByRole('button', {
      name: 'Proceed to review'
    }).click();

    // Verify order review stage is reached
    await expect(
  page.getByRole('button', {
    name: /Place your order|Complete your purchase/i
  })
).toBeVisible();


  }
);