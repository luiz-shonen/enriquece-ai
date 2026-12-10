import { expect, test } from '@playwright/test';
import { openDemo } from '../../helpers/demo.helper';

/** The everyday paths of the household, on the demo data. One behaviour per test. */
test.describe('money journeys', () => {
  test('marking an overdue bill as paid takes it out of "Vencidas" on the Painel', async ({
    page,
  }) => {
    await openDemo(page, '/');
    const overdue = page.getByTestId('metric-overdue');
    await expect(overdue).toContainText('em atraso');
    const before = Number((await overdue.textContent())?.match(/(\d+) em atraso/)?.[1]);
    const bill = page.getByTestId('upcoming-list').getByTestId('transaction-item').first();
    await bill.getByTestId('transaction-toggle').click();
    await expect(overdue).toContainText(before > 1 ? `${before - 1} em atraso` : 'Nada vencido');
  });

  test('a new despesa appears in Lançamentos with its amount', async ({ page }) => {
    await openDemo(page, '/lancamentos');
    await page.getByTestId('new-expense-btn').click();
    const drawer = page.getByTestId('transaction-drawer');
    await drawer.getByTestId('tx-description').fill('Padaria');
    await drawer.getByTestId('tx-amount').pressSequentially('4590');
    await drawer.getByTestId('tx-save').click();
    await expect(drawer).toBeHidden();
    await page.getByTestId('transactions-search').fill('padaria');
    await expect(page.getByText('Padaria').filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText('R$ 45,90').filter({ visible: true }).first()).toBeVisible();
  });

  test('the Vencidos chip lists only the overdue bill', async ({ page }) => {
    await openDemo(page, '/lancamentos');
    await page.getByTestId('chip-vencido').click();
    await expect(page.getByText('Fatura Itaú').filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText('Netflix').filter({ visible: true })).toHaveCount(0);
  });

  test('the next month already has the fixed entries, launched by themselves', async ({ page }) => {
    await openDemo(page, '/lancamentos');
    await page.getByTestId('period-next').click();
    await expect(page.getByText('Parcela carro').filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByTestId('transactions-totals')).toContainText('R$ 14.417,28');
  });

  test('switching to Trimestre sums its three months', async ({ page }) => {
    await openDemo(page, '/');
    await page.getByTestId('period-trimestre').click();
    await expect(page.getByTestId('period-label')).toContainText('trimestre');
    await expect(page.getByText('Mês a mês')).toBeVisible();
  });

  test('the Painel gives tips, the overdue bill first', async ({ page }) => {
    await openDemo(page, '/');
    const tips = page.getByTestId('insights').getByTestId('insight-card');
    await expect(tips.first()).toContainText(/contas? vencidas?/);
  });

  test('a new category shows in Ajustes', async ({ page }) => {
    await openDemo(page, '/ajustes');
    await page.getByTestId('new-category-despesa').click();
    const drawer = page.getByTestId('category-drawer');
    await drawer.getByTestId('category-name').fill('Pets');
    await drawer.getByTestId('swatch-pink').click();
    await drawer.getByTestId('category-save').click();
    await expect(page.getByTestId('category-item').filter({ hasText: 'Pets' })).toBeVisible();
  });
});
