import { Page } from '@playwright/test';

/**
 * Opens the app signed in to "Experimentar sem conta": sample data kept in the browser, so a
 * test never reaches Firebase. Each test gets fresh sample data (its own browser context).
 */
export async function openDemo(page: Page, path = '/'): Promise<void> {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('e2e-demo-ready')) {
      localStorage.clear();
      localStorage.setItem('enriquece:demo', '1');
      localStorage.setItem('theme_mode', 'light');
      sessionStorage.setItem('e2e-demo-ready', '1');
    }
  });
  await page.goto(path);
}
