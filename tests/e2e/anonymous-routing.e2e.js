import { expect, test } from 'playwright/test';

test.describe('anonymous routing', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/auth/me', (route) => route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: '{}',
    }));
    await page.addInitScript(() => window.localStorage.setItem('i18nextLng', 'en'));
  });

  test('login page exposes its accessible entry points', async ({ page }) => {
    await page.goto('/login');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Sign In', level: 1 })).toBeVisible();
    await expect(page.getByLabel('Email Address')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Skip to main content' }))
      .toHaveAttribute('href', '#page-content');
  });

  test('refund administration redirects an anonymous visitor to login', async ({ page }) => {
    await page.goto('/layout/refunds');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Sign In', level: 1 })).toBeVisible();
  });
});
