const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const BRL_COMPACT = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
});

/** 339054 → "R$ 3.390,54". */
export function formatMoney(cents: number): string {
  // Intl puts a non-breaking space after "R$": keep it, so the sign never wraps alone.
  return BRL.format(cents / 100);
}

/** With the sign that says which way it goes: "+ R$ 100,00" or "− R$ 52,00". */
export function formatSignedMoney(cents: number, kind: 'receita' | 'despesa'): string {
  return `${kind === 'receita' ? '+' : '−'} ${formatMoney(Math.abs(cents))}`;
}

/** 1250000 → "R$ 12,5 mil", for the narrow bars of the charts. */
export function formatMoneyCompact(cents: number): string {
  return BRL_COMPACT.format(cents / 100);
}

/**
 * What the person typed in an amount field, in cents: "3.390,54", "3390,54", "3390.54",
 * "R$ 52" all work. Null when there is no number in it.
 */
export function parseMoney(text: string | null | undefined): number | null {
  const raw = (text ?? '').replace(/[^\d,.-]/g, '');
  if (!/\d/.test(raw)) return null;
  const lastComma = raw.lastIndexOf(',');
  const lastDot = raw.lastIndexOf('.');
  let normalized: string;
  if (lastComma > lastDot) {
    // Brazilian: dots group thousands, the comma marks the cents.
    normalized = raw.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > -1 && raw.length - lastDot - 1 === 3 && lastComma === -1) {
    // "3.390": a thousands dot, not cents.
    normalized = raw.replace(/\./g, '');
  } else {
    normalized = raw.replace(/,/g, '');
  }
  const value = Number(normalized);
  return Number.isFinite(value) ? Math.round(Math.abs(value) * 100) : null;
}

/** Cents written back into an amount field: 339054 → "3.390,54". */
export function moneyInputValue(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return '';
  return (cents / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Typing mask for amount fields: the digits fill the cents first, like a bank app. */
export function maskMoneyInput(text: string): string {
  const digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  if (!digits) return '';
  return moneyInputValue(Number(digits));
}

/** 0.234 → "23%". */
export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}
