import { expect, test } from '@playwright/test';
import { assertNoHorizontalOverflow } from '../helpers/design-tokens.helper';
import { openDemo } from '../helpers/demo.helper';

test.describe('smoke', () => {
  test('the login says what the app does and offers Google and the demo', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByTestId('login-title')).toContainText('organizado');
    await expect(page.getByTestId('google-login-btn')).toBeVisible();
    await expect(page.getByTestId('demo-login-btn')).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });

  test('a visitor without an account is sent to the login', async ({ page }) => {
    await page.goto('/lancamentos');
    await expect(page).toHaveURL(/\/login/);
  });

  test('"Experimentar sem conta" opens the Painel with sample data', async ({ page }) => {
    await page.goto('/login');
    await page.getByTestId('demo-login-btn').getByRole('button').click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await expect(page.getByTestId('balance-hero')).toBeVisible();
  });

  for (const path of ['/', '/lancamentos', '/fixas', '/ajustes']) {
    test(`${path} fits the screen without sideways scrolling`, async ({ page }) => {
      await openDemo(page, path);
      await expect(page.locator('main.app-content h1')).toBeVisible();
      await assertNoHorizontalOverflow(page);
    });
  }
});
