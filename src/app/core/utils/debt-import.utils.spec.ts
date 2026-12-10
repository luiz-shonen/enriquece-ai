import { describe, expect, it } from 'vitest';
import type { Debt, RecurringRule, Transaction } from '../models/finance.model';
import { debtProgress, priceInstallment, totalOwed } from './debt.utils';
import {
  parseCsv,
  parseNotionCsv,
  parseNotionDate,
  splitPaymentMethodName,
} from './notion-import.utils';
import { formatPeriod, periodContaining, periodMonths, shiftPeriod } from './period.utils';

const TODAY = new Date(2026, 11, 10);

const debt = (partial: Partial<Debt> = {}): Debt => ({
  id: 'd1',
  creditor: 'Itaú',
  description: 'Carro',
  totalAmount: 100_000,
  interestRate: null,
  startMonth: '2026-10',
  status: 'ativa',
  categoryId: null,
  paymentMethodId: null,
  notes: '',
  createdAt: '',
  updatedAt: '',
  ...partial,
});

const tx = (partial: Partial<Transaction>): Transaction => ({
  id: Math.random().toString(36).slice(2),
  kind: 'despesa',
  description: 'Parcela',
  amount: 10_000,
  status: 'pago',
  month: '2026-10',
  dueDate: '2026-10-10',
  paidAt: '2026-10-10',
  nature: 'fixa',
  categoryId: null,
  paymentMethodId: null,
  recurringId: 'r1',
  debtId: 'd1',
  installment: null,
  notes: '',
  createdAt: '',
  updatedAt: '',
  ...partial,
});

const rule: RecurringRule = {
  id: 'r1',
  kind: 'despesa',
  description: 'Carro · Itaú',
  amount: 10_000,
  dueDay: 10,
  startMonth: '2026-10',
  endMonth: null,
  installments: 10,
  categoryId: null,
  paymentMethodId: null,
  debtId: 'd1',
  active: true,
  notes: '',
  launchedMonths: [],
  createdAt: '',
  updatedAt: '',
};

describe('debtProgress', () => {
  it('counts paid installments and extra payments against the total', () => {
    const p = debtProgress(
      debt(),
      [
        tx({ month: '2026-10' }),
        tx({ month: '2026-11', dueDate: '2026-11-10' }),
        tx({ recurringId: null, amount: 5_000, description: 'Amortização' }),
        tx({ month: '2026-12', dueDate: '2026-12-10', status: 'pendente', paidAt: null }),
      ],
      [rule],
      TODAY,
    );
    expect(p.paid).toBe(25_000);
    expect(p.remaining).toBe(75_000);
    expect(p.percent).toBe(25);
    expect(p.paidInstallments).toBe(2);
    expect(p.totalInstallments).toBe(10);
    expect(p.lastMonth).toBe('2027-07');
    expect(p.overdueCount).toBe(0);
  });

  it('shows a paid-off debt as fully paid and overdue installments as such', () => {
    expect(debtProgress(debt({ status: 'quitada' }), [], [], TODAY)).toMatchObject({
      remaining: 0,
      percent: 100,
    });
    const late = debtProgress(
      debt(),
      [tx({ month: '2026-12', dueDate: '2026-12-05', status: 'pendente', paidAt: null })],
      [rule],
      TODAY,
    );
    expect(late.overdueCount).toBe(1);
    expect(totalOwed([late])).toBe(100_000);
  });

  it('computes a Price-table installment', () => {
    expect(priceInstallment(120_000, 12, null)).toBe(10_000);
    expect(priceInstallment(1_000_000, 12, 2)).toBe(94_560);
  });
});

describe('six-month periods', () => {
  it('rolls six months from the current one, one month per step', () => {
    const p = periodContaining('seis-meses', TODAY);
    expect(periodMonths(p)).toEqual([
      '2026-12',
      '2027-01',
      '2027-02',
      '2027-03',
      '2027-04',
      '2027-05',
    ]);
    expect(formatPeriod(p)).toBe('dez/26 a mai/27');
    expect(periodMonths(shiftPeriod(p, 1))[0]).toBe('2027-01');
  });
});

describe('Notion import', () => {
  const csv = [
    'Descrição,Status,Tipo,Valor,Tipo da categoria,Mês,Vencimento,Forma de Pagamento,Total Despesas',
    'Água,Pago,Despesa,"R$ 105,00",Fixa,"November 1, 2026","November 7, 2026","Luiz - PIX (https://www.notion.so/abc)","R$ 105,00"',
    'Parcela carro 08/18,Pendente,Despesa,"R$ 3.390,54",Variável,01/11/2026,06/11/2026,Luiz - Itaú,',
    'Salário,Pago,Receita,8917.28,,2026-11-01,,,',
    'Sem valor,Pendente,Despesa,,,01/11/2026,,,',
  ].join('\n');

  it('reads quoted fields, semicolons and Notion dates', () => {
    expect(parseCsv('a;b\n"x;y";"he said ""oi"""')).toEqual([
      ['a', 'b'],
      ['x;y', 'he said "oi"'],
    ]);
    expect(parseNotionDate('November 7, 2026')).toEqual([2026, 10, 7]);
    expect(parseNotionDate('07/03/2024')).toEqual([2024, 2, 7]);
    expect(parseNotionDate('7 de março de 2024')).toEqual([2024, 2, 7]);
    expect(parseNotionDate('nov. de 2026')).toEqual([2026, 10, 1]);
  });

  it('turns the export into entries, with installments and payment methods', () => {
    const { rows, problems } = parseNotionCsv(csv);
    expect(rows).toHaveLength(3);
    expect(problems).toEqual(['Linha 5 (Sem valor): sem valor.']);
    expect(rows[0]).toMatchObject({
      paymentMethod: 'Luiz - PIX',
      entry: {
        description: 'Água',
        amount: 10_500,
        status: 'pago',
        month: '2026-11',
        dueDate: '2026-11-07',
        nature: 'fixa',
      },
    });
    expect(rows[1].entry).toMatchObject({
      description: 'Parcela carro',
      amount: 339_054,
      status: 'pendente',
      installment: { current: 8, total: 18 },
    });
    expect(rows[2].entry).toMatchObject({ kind: 'receita', amount: 891_728, dueDate: null });
  });

  it('splits "Luiz - NuBank" into owner and name', () => {
    expect(splitPaymentMethodName('Luiz - NuBank')).toEqual({ owner: 'Luiz', name: 'NuBank' });
    expect(splitPaymentMethodName('Pix')).toEqual({ owner: '', name: 'Pix' });
  });
});
