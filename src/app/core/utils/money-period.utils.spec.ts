import { describe, expect, it } from 'vitest';
import {
  formatMoney,
  formatSignedMoney,
  maskMoneyInput,
  moneyInputValue,
  parseMoney,
} from './money.utils';
import {
  addMonths,
  changePeriodKind,
  dayInMonth,
  daysUntil,
  formatMonthKey,
  formatPeriod,
  monthsBetween,
  periodMonths,
  shiftPeriod,
} from './period.utils';

const plain = (text: string) => text.replace(/ /g, ' ');

describe('money utils', () => {
  it('formats cents as reais, with the sign of the entry when asked', () => {
    expect(plain(formatMoney(339054))).toBe('R$ 3.390,54');
    expect(plain(formatSignedMoney(5200, 'despesa'))).toBe('− R$ 52,00');
    expect(plain(formatSignedMoney(550000, 'receita'))).toBe('+ R$ 5.500,00');
  });

  it('reads what people type in Brazilian or plain notation', () => {
    expect(parseMoney('3.390,54')).toBe(339054);
    expect(parseMoney('3390,54')).toBe(339054);
    expect(parseMoney('3390.54')).toBe(339054);
    expect(parseMoney('R$ 52')).toBe(5200);
    expect(parseMoney('3.390')).toBe(339000);
    expect(parseMoney('')).toBeNull();
    expect(parseMoney('abc')).toBeNull();
  });

  it('fills the cents first while typing, like a bank app', () => {
    expect(maskMoneyInput('5')).toBe('0,05');
    expect(maskMoneyInput('5200')).toBe('52,00');
    expect(maskMoneyInput('339054')).toBe('3.390,54');
    expect(maskMoneyInput('')).toBe('');
    expect(moneyInputValue(339054)).toBe('3.390,54');
  });
});

describe('period utils', () => {
  it('moves across months and years', () => {
    expect(addMonths('2026-11', 2)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(monthsBetween('2026-01', '2026-03')).toBe(2);
    expect(monthsBetween('2026-03', '2025-12')).toBe(-3);
  });

  it('lists the months of a month, quarter, half and year', () => {
    expect(periodMonths({ kind: 'mes', year: 2026, index: 10 })).toEqual(['2026-11']);
    expect(periodMonths({ kind: 'trimestre', year: 2026, index: 3 })).toEqual([
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
    expect(periodMonths({ kind: 'semestre', year: 2026, index: 0 })).toHaveLength(6);
    expect(periodMonths({ kind: 'ano', year: 2026, index: 0 })[11]).toBe('2026-12');
  });

  it('steps to the period before or after, across the year', () => {
    expect(shiftPeriod({ kind: 'mes', year: 2026, index: 11 }, 1)).toEqual({
      kind: 'mes',
      year: 2027,
      index: 0,
    });
    expect(shiftPeriod({ kind: 'trimestre', year: 2026, index: 0 }, -1)).toEqual({
      kind: 'trimestre',
      year: 2025,
      index: 3,
    });
  });

  it('keeps the same months when the kind changes', () => {
    expect(changePeriodKind({ kind: 'mes', year: 2026, index: 10 }, 'trimestre')).toEqual({
      kind: 'trimestre',
      year: 2026,
      index: 3,
    });
    expect(changePeriodKind({ kind: 'trimestre', year: 2026, index: 3 }, 'semestre').index).toBe(1);
  });

  it('names periods and months in Portuguese', () => {
    expect(formatPeriod({ kind: 'mes', year: 2026, index: 10 })).toBe('Novembro de 2026');
    expect(formatPeriod({ kind: 'trimestre', year: 2026, index: 3 })).toBe('4º trimestre de 2026');
    expect(formatPeriod({ kind: 'ano', year: 2026, index: 0 })).toBe('2026');
    expect(formatMonthKey('2026-03', true)).toBe('mar/26');
  });

  it('clamps a due day to the month and counts days until it', () => {
    expect(dayInMonth('2026-02', 31)).toBe('2026-02-28');
    expect(dayInMonth('2026-11', 7)).toBe('2026-11-07');
    const today = new Date(2026, 10, 25);
    expect(daysUntil('2026-11-25', today)).toBe(0);
    expect(daysUntil('2026-11-03', today)).toBe(-22);
    expect(daysUntil('2026-12-01', today)).toBe(6);
  });
});
