import type { Debt, DebtProgress, RecurringRule, Transaction } from '../models/finance.model';
import { isOverdue } from './finance.utils';
import { addMonths } from './period.utils';

/**
 * How a debt stands: what was paid (every paid entry linked to it, installments and extra
 * payments), what is left, the installments of its plan and when the last one falls.
 */
export function debtProgress(
  debt: Debt,
  transactions: readonly Transaction[],
  rules: readonly RecurringRule[],
  today = new Date(),
): DebtProgress {
  const linked = transactions.filter((t) => t.debtId === debt.id);
  const paidEntries = linked.filter((t) => t.status === 'pago');
  const paid = paidEntries.reduce((sum, t) => sum + t.amount, 0);
  const remaining = debt.status === 'quitada' ? 0 : Math.max(0, debt.totalAmount - paid);
  const rule = rules.find((r) => r.debtId === debt.id) ?? null;
  const totalInstallments = rule?.installments ?? null;
  return {
    debt,
    paid,
    remaining,
    percent:
      debt.status === 'quitada'
        ? 100
        : Math.min(100, Math.round((paid / Math.max(debt.totalAmount, 1)) * 100)),
    paidInstallments: paidEntries.filter((t) => t.recurringId !== null).length,
    totalInstallments,
    installmentAmount: rule?.amount ?? null,
    lastMonth:
      rule && totalInstallments !== null ? addMonths(rule.startMonth, totalInstallments - 1) : null,
    overdueCount: linked.filter((t) => isOverdue(t, today)).length,
  };
}

/** The total of what is still owed across debts that are not paid off. */
export function totalOwed(progress: readonly DebtProgress[]): number {
  return progress.reduce((sum, p) => sum + p.remaining, 0);
}

/**
 * The monthly installment for a loan with compound interest (Price table), in cents.
 * `rate` is monthly percent (1.49 = 1,49% a.m.); without interest, total ÷ installments.
 */
export function priceInstallment(total: number, installments: number, rate: number | null): number {
  if (installments <= 0) return 0;
  const i = (rate ?? 0) / 100;
  if (i <= 0) return Math.round(total / installments);
  return Math.round((total * i) / (1 - Math.pow(1 + i, -installments)));
}
