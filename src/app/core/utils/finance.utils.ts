import type {
  CategoryTotal,
  MonthTotal,
  PeriodSummary,
  RecurringRule,
  Transaction,
  TransactionInput,
} from '../models/finance.model';
import { addMonths, dayInMonth, daysUntil, monthsBetween } from './period.utils';

/** A pending entry whose due day already passed. */
export function isOverdue(transaction: Transaction, today = new Date()): boolean {
  return (
    transaction.status === 'pendente' &&
    !!transaction.dueDate &&
    daysUntil(transaction.dueDate, today) < 0
  );
}

function totalsBy(
  transactions: readonly Transaction[],
  key: (t: Transaction) => string | null,
): CategoryTotal[] {
  const grand = transactions.reduce((sum, t) => sum + t.amount, 0);
  const map = new Map<string | null, { total: number; count: number }>();
  for (const t of transactions) {
    const id = key(t);
    const entry = map.get(id) ?? { total: 0, count: 0 };
    entry.total += t.amount;
    entry.count += 1;
    map.set(id, entry);
  }
  return [...map.entries()]
    .map(([categoryId, { total, count }]) => ({
      categoryId,
      total,
      count,
      share: grand > 0 ? total / grand : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

/** Totals of the entries of the given months (entries of other months are left out). */
export function summarize(
  transactions: readonly Transaction[],
  months: readonly string[],
  today = new Date(),
): PeriodSummary {
  const inPeriod = transactions.filter((t) => months.includes(t.month));
  const expenses = inPeriod.filter((t) => t.kind === 'despesa');
  const incomes = inPeriod.filter((t) => t.kind === 'receita');
  const sum = (list: readonly Transaction[]) => list.reduce((total, t) => total + t.amount, 0);

  const income = sum(incomes);
  const incomeReceived = sum(incomes.filter((t) => t.status === 'pago'));
  const expense = sum(expenses);
  const expensePaid = sum(expenses.filter((t) => t.status === 'pago'));
  const overdue = expenses.filter((t) => isOverdue(t, today));

  const byMonth: MonthTotal[] = months.map((month) => ({
    month,
    income: sum(incomes.filter((t) => t.month === month)),
    expense: sum(expenses.filter((t) => t.month === month)),
  }));

  return {
    income,
    incomeReceived,
    incomePending: income - incomeReceived,
    expense,
    expensePaid,
    expensePending: expense - expensePaid,
    balance: income - expense,
    realizedBalance: incomeReceived - expensePaid,
    fixedExpense: sum(expenses.filter((t) => t.nature === 'fixa')),
    variableExpense: sum(expenses.filter((t) => t.nature === 'variavel')),
    overdueCount: overdue.length,
    overdueAmount: sum(overdue),
    expenseByCategory: totalsBy(expenses, (t) => t.categoryId),
    incomeByCategory: totalsBy(incomes, (t) => t.categoryId),
    byMonth,
  };
}

/** Whether a fixed entry has an entry in `month`, and which installment it is. */
export function recurringOccurrence(
  rule: RecurringRule,
  month: string,
): { installment: number | null } | null {
  if (!rule.active) return null;
  const offset = monthsBetween(rule.startMonth, month);
  if (offset < 0) return null;
  if (rule.endMonth && monthsBetween(month, rule.endMonth) < 0) return null;
  if (rule.installments !== null) {
    if (offset >= rule.installments) return null;
    return { installment: offset + 1 };
  }
  return { installment: null };
}

/** The entry a fixed rule launches into a month. */
export function recurringEntry(rule: RecurringRule, month: string): TransactionInput | null {
  const occurrence = recurringOccurrence(rule, month);
  if (!occurrence) return null;
  const total = rule.installments;
  return {
    kind: rule.kind,
    description: rule.description,
    amount: rule.amount,
    status: 'pendente',
    month,
    dueDate: dayInMonth(month, rule.dueDay),
    paidAt: null,
    nature: 'fixa',
    categoryId: rule.categoryId,
    paymentMethodId: rule.paymentMethodId,
    recurringId: rule.id,
    debtId: rule.debtId,
    installment:
      occurrence.installment !== null && total !== null
        ? { current: occurrence.installment, total }
        : null,
    notes: rule.notes,
  };
}

/**
 * The fixed entries still to launch: every month from `fromMonth` to `toMonth` the rule covers
 * and has not launched yet (`launchedMonths`), nor has an entry for already.
 */
export function pendingRecurringEntries(
  rules: readonly RecurringRule[],
  existing: readonly Transaction[],
  fromMonth: string,
  toMonth: string,
): TransactionInput[] {
  const entries: TransactionInput[] = [];
  const span = monthsBetween(fromMonth, toMonth);
  for (let step = 0; step <= span; step++) {
    const month = addMonths(fromMonth, step);
    for (const rule of rules) {
      if (rule.launchedMonths.includes(month)) continue;
      if (existing.some((t) => t.recurringId === rule.id && t.month === month)) continue;
      const entry = recurringEntry(rule, month);
      if (entry) entries.push(entry);
    }
  }
  return entries;
}

/** "08/18" for an installment. */
export function formatInstallment(installment: { current: number; total: number } | null): string {
  if (!installment) return '';
  const width = String(installment.total).length < 2 ? 2 : String(installment.total).length;
  return `${String(installment.current).padStart(width, '0')}/${String(installment.total).padStart(width, '0')}`;
}

/** "Parcela carro 08/18" → { description: "Parcela carro", installment: 8 of 18 }. */
export function splitInstallmentFromDescription(text: string): {
  description: string;
  installment: { current: number; total: number } | null;
} {
  const match = /^(.*?)[\s-]*(\d{1,3})\s*\/\s*(\d{1,3})\s*$/.exec(text.trim());
  if (!match) return { description: text.trim(), installment: null };
  const current = Number(match[2]);
  const total = Number(match[3]);
  if (current < 1 || total < current) return { description: text.trim(), installment: null };
  return { description: match[1].trim(), installment: { current, total } };
}
