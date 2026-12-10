import { describe, expect, it } from 'vitest';
import type { Transaction } from '../../core/models';
import { EMPTY_FILTERS, filterTransactions, groupTransactions } from './transactions.filters';

const TODAY = new Date(2026, 10, 25);

function tx(partial: Partial<Transaction>): Transaction {
  return {
    id: partial.description ?? 'x',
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

const list = [
  tx({ description: 'Água', nature: 'fixa', status: 'pago', categoryId: 'moradia' }),
  tx({
    description: 'Fatura Itaú',
    dueDate: '2026-11-03',
    amount: 1_173_800,
    categoryId: 'cartao',
  }),
  tx({ description: 'Mercado', dueDate: '2026-11-28', categoryId: 'mercado', notes: 'Atacadão' }),
  tx({
    description: 'Salário',
    kind: 'receita',
    status: 'pago',
    amount: 891_728,
    dueDate: '2026-11-05',
  }),
];
const names = (items: readonly Transaction[]) => items.map((t) => t.description);

describe('filterTransactions', () => {
  it('shows everything with no filter', () => {
    expect(filterTransactions(list, EMPTY_FILTERS, TODAY)).toHaveLength(4);
  });

  it('adds chips of one kind and narrows across kinds', () => {
    expect(
      names(filterTransactions(list, { ...EMPTY_FILTERS, chips: ['pendente', 'pago'] }, TODAY)),
    ).toHaveLength(4);
    expect(
      names(filterTransactions(list, { ...EMPTY_FILTERS, chips: ['despesa', 'vencido'] }, TODAY)),
    ).toEqual(['Fatura Itaú']);
    expect(names(filterTransactions(list, { ...EMPTY_FILTERS, chips: ['fixa'] }, TODAY))).toEqual([
      'Água',
    ]);
  });

  it('searches description, notes and amount, ignoring accents and case', () => {
    expect(names(filterTransactions(list, { ...EMPTY_FILTERS, search: 'agua' }, TODAY))).toEqual([
      'Água',
    ]);
    expect(names(filterTransactions(list, { ...EMPTY_FILTERS, search: 'atacad' }, TODAY))).toEqual([
      'Mercado',
    ]);
    expect(names(filterTransactions(list, { ...EMPTY_FILTERS, search: '11738' }, TODAY))).toEqual([
      'Fatura Itaú',
    ]);
  });

  it('filters by category, including "sem categoria"', () => {
    expect(
      names(filterTransactions(list, { ...EMPTY_FILTERS, categoryId: 'none' }, TODAY)),
    ).toEqual(['Salário']);
  });
});

describe('groupTransactions', () => {
  const labels = { category: (id: string | null) => id ?? '', paymentMethod: () => '' };

  it('groups by due day in date order, with the net of each day', () => {
    const groups = groupTransactions(list, 'dueDate', labels);
    expect(groups.map((g) => g.id)).toEqual([
      '2026-11-03',
      '2026-11-05',
      '2026-11-10',
      '2026-11-28',
    ]);
    expect(groups[0].label).toBe('03/11 · terça');
    expect(groups[1].net).toBe(891_728);
  });

  it('groups by category with the biggest spending first', () => {
    const groups = groupTransactions(list, 'category', labels);
    expect(groups[0].id).toBe('cartao');
    expect(groups.at(-1)?.label).toBe('Sem categoria');
  });

  it('returns one unlabelled group, or none for an empty list', () => {
    expect(groupTransactions(list, 'none', labels)).toHaveLength(1);
    expect(groupTransactions([], 'none', labels)).toEqual([]);
  });
});
