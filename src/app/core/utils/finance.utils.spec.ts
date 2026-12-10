import { describe, expect, it } from 'vitest';
import type { Category, RecurringRule, Transaction } from '../models/finance.model';
import {
  formatInstallment,
  isOverdue,
  pendingRecurringEntries,
  recurringEntry,
  splitInstallmentFromDescription,
  summarize,
} from './finance.utils';
import { buildInsights } from './insights.utils';

const TODAY = new Date(2026, 10, 25);

function tx(partial: Partial<Transaction>): Transaction {
  return {
    id: Math.random().toString(36).slice(2),
    kind: 'despesa',
    description: 'Conta',
    amount: 10_000,
    status: 'pendente',
    month: '2026-11',
    dueDate: '2026-11-10',
    paidAt: null,
    nature: 'variavel',
    categoryId: null,
    paymentMethodId: null,
    recurringId: null,
    debtId: null,
    installment: null,
    notes: '',
    createdAt: '',
    updatedAt: '',
    ...partial,
  };
}

function rule(partial: Partial<RecurringRule>): RecurringRule {
  return {
    id: 'r1',
    kind: 'despesa',
    description: 'Água',
    amount: 10_500,
    dueDay: 7,
    startMonth: '2026-08',
    endMonth: null,
    installments: null,
    categoryId: 'moradia',
    paymentMethodId: null,
    debtId: null,
    active: true,
    notes: '',
    launchedMonths: [],
    createdAt: '',
    updatedAt: '',
    ...partial,
  };
}

describe('summarize', () => {
  it('adds up receitas, despesas, paid, pending, fixed and overdue of the months asked', () => {
    const list = [
      tx({ kind: 'receita', amount: 1_000_000, status: 'pago' }),
      tx({ amount: 300_000, status: 'pago', nature: 'fixa', categoryId: 'moradia' }),
      tx({ amount: 100_000, dueDate: '2026-11-03', categoryId: 'mercado' }),
      tx({ amount: 50_000, dueDate: '2026-11-30', categoryId: 'mercado' }),
      tx({ amount: 999_999, month: '2026-10' }),
    ];
    const s = summarize(list, ['2026-11'], TODAY);
    expect(s.income).toBe(1_000_000);
    expect(s.expense).toBe(450_000);
    expect(s.expensePaid).toBe(300_000);
    expect(s.expensePending).toBe(150_000);
    expect(s.balance).toBe(550_000);
    expect(s.realizedBalance).toBe(700_000);
    expect(s.fixedExpense).toBe(300_000);
    expect(s.overdueCount).toBe(1);
    expect(s.overdueAmount).toBe(100_000);
    expect(s.expenseByCategory[0]).toMatchObject({ categoryId: 'moradia', total: 300_000 });
    expect(s.expenseByCategory[1]).toMatchObject({ categoryId: 'mercado', count: 2 });
  });

  it('knows an entry is overdue only while pending and past its day', () => {
    expect(isOverdue(tx({ dueDate: '2026-11-24' }), TODAY)).toBe(true);
    expect(isOverdue(tx({ dueDate: '2026-11-25' }), TODAY)).toBe(false);
    expect(isOverdue(tx({ dueDate: '2026-11-24', status: 'pago' }), TODAY)).toBe(false);
    expect(isOverdue(tx({ dueDate: null }), TODAY)).toBe(false);
  });
});

describe('fixed entries', () => {
  it('launches a fixed entry on its day, pending and marked fixa', () => {
    expect(recurringEntry(rule({}), '2026-11')).toMatchObject({
      dueDate: '2026-11-07',
      status: 'pendente',
      nature: 'fixa',
      recurringId: 'r1',
      installment: null,
    });
  });

  it('numbers installments and stops after the last one', () => {
    const car = rule({ startMonth: '2026-04', installments: 18 });
    expect(recurringEntry(car, '2026-11')?.installment).toEqual({ current: 8, total: 18 });
    expect(recurringEntry(car, '2027-09')?.installment).toEqual({ current: 18, total: 18 });
    expect(recurringEntry(car, '2027-10')).toBeNull();
    expect(recurringEntry(car, '2026-03')).toBeNull();
  });

  it('respects the end month and a paused rule', () => {
    expect(recurringEntry(rule({ endMonth: '2026-10' }), '2026-11')).toBeNull();
    expect(recurringEntry(rule({ active: false }), '2026-11')).toBeNull();
  });

  it('does not launch twice, nor bring back an entry that was deleted', () => {
    const rules = [rule({ launchedMonths: ['2026-11'] }), rule({ id: 'r2', description: 'Luz' })];
    const existing = [tx({ recurringId: 'r2', month: '2026-11' })];
    const pending = pendingRecurringEntries(rules, existing, '2026-11', '2026-12');
    expect(pending.map((e) => `${e.recurringId} ${e.month}`)).toEqual(['r1 2026-12', 'r2 2026-12']);
  });

  it('formats and reads installments ("Parcela carro 08/18")', () => {
    expect(formatInstallment({ current: 8, total: 18 })).toBe('08/18');
    expect(splitInstallmentFromDescription('Parcela carro 08/18')).toEqual({
      description: 'Parcela carro',
      installment: { current: 8, total: 18 },
    });
    expect(splitInstallmentFromDescription('Netflix').installment).toBeNull();
    expect(splitInstallmentFromDescription('Algo 20/18').installment).toBeNull();
  });
});

describe('buildInsights', () => {
  const categories: Category[] = [
    { id: 'cartao', name: 'Cartão de crédito', kind: 'despesa', hue: 'indigo', budget: 0 },
    { id: 'mercado', name: 'Mercado', kind: 'despesa', hue: 'lime', budget: 100_000 },
    { id: 'lazer', name: 'Lazer', kind: 'despesa', hue: 'orange', budget: 0 },
  ];
  const ids = (list: { id: string }[]) => list.map((i) => i.id);

  it('warns about overdue bills first, then bills due this week', () => {
    const insights = buildInsights({
      transactions: [
        tx({ description: 'Fatura', dueDate: '2026-11-03', amount: 50_000 }),
        tx({ description: 'Luz', dueDate: '2026-11-28', amount: 20_000 }),
        tx({ kind: 'receita', amount: 1_000_000, status: 'pago' }),
      ],
      months: ['2026-11'],
      categories,
      today: TODAY,
    });
    expect(insights[0].id).toBe('overdue');
    expect(insights[0].message).toContain('Fatura');
    expect(ids(insights)).toContain('due-soon');
  });

  it('says when spending passes income, and praises a good saving rate', () => {
    const negative = buildInsights({
      transactions: [
        tx({ kind: 'receita', amount: 100_000 }),
        tx({ amount: 150_000, dueDate: null }),
      ],
      months: ['2026-11'],
      categories,
      today: TODAY,
    });
    expect(ids(negative)).toContain('negative-balance');

    const saving = buildInsights({
      transactions: [
        tx({ kind: 'receita', amount: 100_000 }),
        tx({ amount: 50_000, dueDate: null }),
      ],
      months: ['2026-11'],
      categories,
      today: TODAY,
    });
    expect(saving.find((i) => i.id === 'saving-rate')?.tone).toBe('success');
  });

  it('flags a category well above its own average and a passed budget', () => {
    const history = ['2026-08', '2026-09', '2026-10'].map((month) =>
      tx({ month, categoryId: 'cartao', amount: 800_000, status: 'pago', dueDate: null }),
    );
    const insights = buildInsights({
      transactions: [
        ...history,
        tx({ categoryId: 'cartao', amount: 1_173_800, dueDate: null }),
        tx({ categoryId: 'mercado', amount: 150_000, dueDate: null }),
        tx({ categoryId: 'lazer', amount: 10_000, dueDate: null }),
        tx({ kind: 'receita', amount: 2_000_000, dueDate: null }),
      ],
      months: ['2026-11'],
      categories,
      today: TODAY,
    });
    const spike = insights.find((i) => i.id === 'spike-cartao');
    expect(spike?.title).toBe('Cartão de crédito subiu 47%');
    expect(ids(insights)).toContain('budget-mercado');
    expect(ids(insights)).toContain('top-category');
  });

  it('celebrates installments that end this month', () => {
    const insights = buildInsights({
      transactions: [
        tx({
          description: 'Parcela carro',
          installment: { current: 18, total: 18 },
          dueDate: null,
        }),
      ],
      months: ['2026-11'],
      categories,
      today: TODAY,
    });
    expect(insights.find((i) => i.id === 'installments-ending')?.tone).toBe('success');
  });
});
