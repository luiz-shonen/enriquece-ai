import { expect, test } from '@playwright/test';
import { openDemo } from '../../helpers/demo.helper';

/** Dívidas and the period shortcuts, on the demo data. One behaviour per test. */
test.describe('debts and periods', () => {
  test('a new debt in installments shows what is left and launches its installment', async ({
    page,
  }) => {
    await openDemo(page, '/dividas');
    await page.getByTestId('new-debt').click();
    const drawer = page.getByTestId('debt-drawer');
    await drawer.getByTestId('debt-creditor').fill('Loja Magalu');
    await drawer.getByTestId('debt-installments').fill('10');
    await drawer.getByTestId('debt-next').fill('3');
    await drawer.getByTestId('debt-installment-amount').pressSequentially('20000');
    await expect(drawer.getByTestId('debt-plan-total')).toContainText('R$ 1.600,00');
    await drawer.getByTestId('debt-save').click();
    await expect(drawer).toBeHidden();
    await expect(page.getByTestId('debt-item').filter({ hasText: 'Loja Magalu' })).toContainText(
      'R$ 1.600,00',
    );
    await page.goto('/lancamentos');
    await expect(page.getByText('Loja Magalu').filter({ visible: true }).first()).toBeVisible();
  });

  test('an extra payment lowers what is left', async ({ page }) => {
    await openDemo(page, '/dividas');
    await page.getByTestId('debt-item').filter({ hasText: 'Nubank' }).click();
    const drawer = page.getByTestId('debt-drawer');
    await expect(drawer).toContainText('R$ 4.500,00');
    await drawer.getByTestId('debt-extra-amount').pressSequentially('50000');
    await drawer.getByTestId('debt-extra-save').click();
    await expect(drawer).toContainText('R$ 4.000,00');
  });

  test('"Próximos 6 meses" shows six months from this one', async ({ page }) => {
    await openDemo(page, '/');
    await page.getByTestId('preset-proximos-6').click();
    await expect(page.getByTestId('period-label')).toContainText(' a ');
    await expect(page.locator('.enr-month-chart__month')).toHaveCount(6);
  });

  test('Ajustes lists the people of the household', async ({ page }) => {
    await openDemo(page, '/ajustes');
    await expect(page.getByTestId('member')).toHaveCount(1);
    await expect(page.getByTestId('member')).toContainText('Visitante');
  });
});
