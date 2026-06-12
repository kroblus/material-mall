import { expect, test } from 'playwright/test';

const fullstackEnabled = process.env.E2E_FULLSTACK === 'true';
const password = 'password';

const login = async (page, email) => {
  await page.goto('/login');
  await page.getByLabel('Email Address').fill(email);
  await page.getByLabel('Password').fill(password);

  const loginResponsePromise = page.waitForResponse((response) => (
    response.url().includes('/api/auth/login')
    && response.request().method() === 'POST'
  ));

  await page.getByRole('button', { name: 'Sign In' }).click();
  const loginResponse = await loginResponsePromise;
  const responseText = await loginResponse.text();
  expect(
    loginResponse.ok(),
    `Login failed with ${loginResponse.status()}: ${responseText}`,
  ).toBeTruthy();

  const payload = JSON.parse(responseText);
  expect(payload.user.password).toBeUndefined();
  return payload;
};

test.describe('@fullstack seeded role sessions', () => {
  test.skip(!fullstackEnabled, 'Set E2E_FULLSTACK=true and start the seeded API.');

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('i18nextLng', 'en'));
  });

  test('admin restores its session and can open refund work orders', async ({ page }) => {
    await login(page, 'admin@example.com');

    await expect(page).toHaveURL(/\/layout$/);
    await expect(page.getByRole('heading', { name: 'Admin dashboard', level: 1 })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Admin dashboard', level: 1 })).toBeVisible();

    await page.goto('/layout/refunds');
    await expect(page.getByRole('heading', { name: 'Merchant-group refunds', level: 1 })).toBeVisible();
    await expect(page.getByText('Full merchant-group refunds only')).toBeVisible();
  });

  test('merchant restores its session and cannot open administrator refunds', async ({ page }) => {
    await login(page, 'merchant@example.com');

    await expect(page).toHaveURL(/\/layout$/);
    await expect(page.getByRole('heading', { name: 'Store dashboard', level: 1 })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Store dashboard', level: 1 })).toBeVisible();

    await page.goto('/layout/settlements');
    await expect(page.getByRole('heading', { name: 'Settlement ledger', level: 1 })).toBeVisible();

    await page.goto('/layout/refunds');
    await expect(page).toHaveURL(/\/layout$/);
    await expect(page.getByRole('heading', { name: 'Store dashboard', level: 1 })).toBeVisible();
  });

  test('delivery person restores its session and only sees delivery operations', async ({ page }) => {
    await login(page, 'driver@example.com');

    await expect(page).toHaveURL(/\/layout$/);
    await expect(page.getByRole('heading', { name: 'Delivery dashboard', level: 1 })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Delivery dashboard', level: 1 })).toBeVisible();

    await page.goto('/layout/deliveries');
    await expect(page.getByRole('heading', { name: 'My deliveries', level: 1 })).toBeVisible();

    await page.goto('/layout/refunds');
    await expect(page).toHaveURL(/\/layout$/);
    await expect(page.getByRole('heading', { name: 'Delivery dashboard', level: 1 })).toBeVisible();
  });

  test('buyer restores its session and is redirected away from management routes', async ({ page }) => {
    await login(page, 'buyer@example.com');

    await expect(page).toHaveURL(/\/$/);
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'My account', level: 1 })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: 'My account', level: 1 })).toBeVisible();

    await page.goto('/layout/refunds');
    await expect(page).toHaveURL(/\/$/);
  });
});
