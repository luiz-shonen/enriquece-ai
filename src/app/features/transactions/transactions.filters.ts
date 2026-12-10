import type { Transaction, TransactionGrouping } from '../../core/models';
import { formatDay, isOverdue } from '../../core/utils';

/** The chips above the list: one bar, three dimensions (kind, status, nature). */
export type TransactionChip =
  | 'all'
  | 'despesa'
  | 'receita'
  | 'pendente'
  | 'pago'
  | 'vencido'
  | 'fixa'
  | 'variavel';

export interface TransactionFilters {
  readonly chips: readonly TransactionChip[];
  readonly search: string;
  readonly categoryId: string;
  readonly paymentMethodId: string;
}

export const EMPTY_FILTERS: TransactionFilters = {
  chips: ['all'],
  search: '',
  categoryId: '',
  paymentMethodId: '',
};

function plain(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Chips of the same dimension add up (Pendentes or Vencidos); different dimensions narrow
 * (Despesas and Pendentes). The search reads description, notes and the amount as typed.
 */
export function filterTransactions(
  list: readonly Transaction[],
  filters: TransactionFilters,
  today = new Date(),
): Transaction[] {
  const chips = filters.chips.filter((c) => c !== 'all');
  const kinds = chips.filter((c) => c === 'despesa' || c === 'receita');
  const statuses = chips.filter((c) => c === 'pendente' || c === 'pago' || c === 'vencido');
  const natures = chips.filter((c) => c === 'fixa' || c === 'variavel');
  const query = plain(filters.search.trim());

  return list.filter((t) => {
    if (kinds.length && !kinds.includes(t.kind)) return false;
    if (statuses.length) {
      const matches = statuses.some((s) =>
        s === 'vencido' ? isOverdue(t, today) : t.status === s,
      );
      if (!matches) return false;
    }
    if (natures.length && !natures.includes(t.nature)) return false;
    if (filters.categoryId) {
      const wanted = filters.categoryId === 'none' ? null : filters.categoryId;
      if (t.categoryId !== wanted) return false;
    }
    if (filters.paymentMethodId) {
      const wanted = filters.paymentMethodId === 'none' ? null : filters.paymentMethodId;
      if (t.paymentMethodId !== wanted) return false;
    }
    if (query) {
      const amount = (t.amount / 100).toFixed(2).replace('.', ',');
      const haystack = plain(`${t.description} ${t.notes} ${amount}`);
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export interface TransactionGroup {
  readonly id: string;
  readonly label: string;
  readonly items: readonly Transaction[];
  /** Receitas minus despesas of the group. */
  readonly net: number;
}

/** Splits the list for the chosen grouping, keeping its order inside each group. */
export function groupTransactions(
  list: readonly Transaction[],
  grouping: TransactionGrouping,
  labels: {
    category: (id: string | null) => string;
    paymentMethod: (id: string | null) => string;
  },
): TransactionGroup[] {
  if (grouping === 'none') {
    return list.length ? [{ id: 'all', label: '', items: list, net: net(list) }] : [];
  }
  const keyOf = (t: Transaction): [string, string] => {
    switch (grouping) {
      case 'dueDate':
        return t.dueDate
          ? [t.dueDate, weekdayLabel(t.dueDate)]
          : [`${t.month}-99`, 'Sem vencimento'];
      case 'category':
        return [t.categoryId ?? 'none', labels.category(t.categoryId) || 'Sem categoria'];
      case 'paymentMethod':
        return [
          t.paymentMethodId ?? 'none',
          labels.paymentMethod(t.paymentMethodId) || 'Sem forma de pagamento',
        ];
      case 'status':
        return t.status === 'pago'
          ? ['2', 'Pagos e recebidos']
          : isOverdue(t)
            ? ['0', 'Vencidos']
            : ['1', 'Pendentes'];
    }
  };
  const groups = new Map<string, { label: string; items: Transaction[] }>();
  for (const t of list) {
    const [key, label] = keyOf(t);
    const group = groups.get(key) ?? { label, items: [] };
    group.items.push(t);
    groups.set(key, group);
  }
  const ordered = [...groups.entries()].map(([id, g]) => ({
    id,
    label: g.label,
    items: g.items,
    net: net(g.items),
  }));
  if (grouping === 'dueDate' || grouping === 'status') {
    return ordered.sort((a, b) => (a.id < b.id ? -1 : 1));
  }
  // Categories and payment methods: biggest spending first.
  return ordered.sort((a, b) => a.net - b.net);
}

function net(list: readonly Transaction[]): number {
  return list.reduce((sum, t) => sum + (t.kind === 'receita' ? t.amount : -t.amount), 0);
}

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

/** "07/11 · sexta". */
function weekdayLabel(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return `${formatDay(day)} · ${WEEKDAYS[new Date(y, m - 1, d).getDay()]}`;
}
