import type { Period, PeriodKind } from '../models/finance.model';

const MONTH_NAMES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;

const MONTHS_IN: Readonly<Record<PeriodKind, number>> = {
  mes: 1,
  trimestre: 3,
  semestre: 6,
  ano: 12,
  'seis-meses': 6,
};

/** Rolling periods start on any month; calendar ones on a multiple of their size. */
function isRolling(kind: PeriodKind): boolean {
  return kind === 'seis-meses';
}

/** The first month of the period, 0-based from January of its year. */
function firstMonthIndex(period: Period): number {
  return isRolling(period.kind) ? period.index : period.index * MONTHS_IN[period.kind];
}

export const PERIOD_KIND_LABELS: Readonly<Record<PeriodKind, string>> = {
  mes: 'Mês',
  trimestre: 'Trimestre',
  semestre: 'Semestre',
  ano: 'Ano',
  'seis-meses': 'Próximos 6 meses',
};

/** "2026-11" for November 2026 (month 10, zero-based). */
export function monthKey(year: number, monthIndex: number): string {
  const date = new Date(year, monthIndex, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** "2026-11" → { year: 2026, monthIndex: 10 }; null when it is not a month. */
export function parseMonthKey(
  key: string | null | undefined,
): { year: number; monthIndex: number } | null {
  const match = /^(\d{4})-(\d{2})$/.exec(key ?? '');
  if (!match) return null;
  const monthIndex = Number(match[2]) - 1;
  return monthIndex >= 0 && monthIndex < 12 ? { year: Number(match[1]), monthIndex } : null;
}

export function currentMonthKey(today = new Date()): string {
  return monthKey(today.getFullYear(), today.getMonth());
}

/** "2026-11" plus 2 → "2027-01". */
export function addMonths(key: string, amount: number): string {
  const parsed = parseMonthKey(key);
  if (!parsed) return key;
  return monthKey(parsed.year, parsed.monthIndex + amount);
}

/** Months from `from` to `to` ("2026-01" → "2026-03" is 2); negative when `to` is earlier. */
export function monthsBetween(from: string, to: string): number {
  const a = parseMonthKey(from);
  const b = parseMonthKey(to);
  if (!a || !b) return 0;
  return (b.year - a.year) * 12 + (b.monthIndex - a.monthIndex);
}

/** "2026-11" → "novembro de 2026"; short: "nov/26". */
export function formatMonthKey(key: string, short = false): string {
  const parsed = parseMonthKey(key);
  if (!parsed) return key;
  const name = MONTH_NAMES[parsed.monthIndex];
  return short
    ? `${name.slice(0, 3)}/${String(parsed.year).slice(2)}`
    : `${name} de ${parsed.year}`;
}

/** The period of a kind that holds today (or `today`). */
export function periodContaining(kind: PeriodKind, today = new Date()): Period {
  const month = today.getMonth();
  return {
    kind,
    year: today.getFullYear(),
    index: isRolling(kind) ? month : Math.floor(month / MONTHS_IN[kind]),
  };
}

/** Every month of the period, in order. */
export function periodMonths(period: Period): string[] {
  const first = firstMonthIndex(period);
  return Array.from({ length: MONTHS_IN[period.kind] }, (_, offset) =>
    monthKey(period.year, first + offset),
  );
}

/** The period before (-1) or after (+1). */
export function shiftPeriod(period: Period, step: number): Period {
  if (isRolling(period.kind)) {
    // A rolling window moves one month at a time.
    const absolute = period.year * 12 + period.index + step;
    return {
      kind: period.kind,
      year: Math.floor(absolute / 12),
      index: ((absolute % 12) + 12) % 12,
    };
  }
  const perYear = 12 / MONTHS_IN[period.kind];
  const absolute = period.year * perYear + period.index + step;
  return {
    kind: period.kind,
    year: Math.floor(absolute / perYear),
    index: ((absolute % perYear) + perYear) % perYear,
  };
}

/** "Novembro de 2026", "4º trimestre de 2026", "2º semestre de 2026", "2026". */
export function formatPeriod(period: Period): string {
  switch (period.kind) {
    case 'mes': {
      const name = MONTH_NAMES[period.index];
      return `${name.charAt(0).toUpperCase()}${name.slice(1)} de ${period.year}`;
    }
    case 'trimestre':
      return `${period.index + 1}º trimestre de ${period.year}`;
    case 'semestre':
      return `${period.index + 1}º semestre de ${period.year}`;
    case 'ano':
      return String(period.year);
    case 'seis-meses': {
      const months = periodMonths(period);
      return `${formatMonthKey(months[0], true)} a ${formatMonthKey(months[5], true)}`;
    }
  }
}

/** A period changed to another kind, around the same months ("novembro" → "4º trimestre"). */
export function changePeriodKind(period: Period, kind: PeriodKind): Period {
  const firstMonth = firstMonthIndex(period);
  return {
    kind,
    year: period.year,
    index: isRolling(kind) ? firstMonth : Math.floor(firstMonth / MONTHS_IN[kind]),
  };
}

/** "2026-11-07" for the given day of a month, clamped to the month's last day. */
export function dayInMonth(key: string, day: number): string {
  const parsed = parseMonthKey(key);
  if (!parsed) return '';
  const last = new Date(parsed.year, parsed.monthIndex + 1, 0).getDate();
  return `${key}-${String(Math.min(Math.max(day, 1), last)).padStart(2, '0')}`;
}

/** "2026-11-07" → "07/11"; with the year: "07/11/2026". */
export function formatDay(day: string | null | undefined, withYear = false): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day ?? '');
  if (!match) return '';
  return withYear ? `${match[3]}/${match[2]}/${match[1]}` : `${match[3]}/${match[2]}`;
}

/** Whole days from today to `day`: 0 today, negative when it already passed. */
export function daysUntil(day: string, today = new Date()): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return Number.NaN;
  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((target.getTime() - start.getTime()) / 86_400_000);
}
