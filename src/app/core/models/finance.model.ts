/**
 * The money vocabulary of Enriquece aí. Amounts are always whole cents (integers), so sums
 * never drift; months are "2026-11" and days "2026-11-07" (local calendar, no time zone).
 */

export type TransactionKind = 'despesa' | 'receita';

/** "Pago" for a despesa, "Recebido" for a receita: both mean the money already moved. */
export type TransactionStatus = 'pendente' | 'pago';

/** Fixa: repeats every month (rent, subscriptions); variável: changes or happens once. */
export type CostNature = 'fixa' | 'variavel';

export type CategoryHue =
  | 'teal'
  | 'blue'
  | 'indigo'
  | 'violet'
  | 'grape'
  | 'pink'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'lime'
  | 'cyan'
  | 'gray';

export const CATEGORY_HUES: readonly CategoryHue[] = [
  'teal',
  'blue',
  'indigo',
  'violet',
  'grape',
  'pink',
  'red',
  'orange',
  'yellow',
  'lime',
  'cyan',
  'gray',
];

export const CATEGORY_HUE_LABELS: Readonly<Record<CategoryHue, string>> = {
  teal: 'Verde-água',
  blue: 'Azul',
  indigo: 'Anil',
  violet: 'Violeta',
  grape: 'Uva',
  pink: 'Rosa',
  red: 'Vermelho',
  orange: 'Laranja',
  yellow: 'Amarelo',
  lime: 'Lima',
  cyan: 'Ciano',
  gray: 'Cinza',
};

/** The CSS colour of a hue, for `enr-badge [hue]` and the category bars. */
export function hueColor(hue: CategoryHue | null | undefined): string {
  return `var(--enr-hue-${hue ?? 'gray'})`;
}

export interface Category {
  readonly id: string;
  readonly name: string;
  readonly kind: TransactionKind;
  readonly hue: CategoryHue;
  /** Monthly limit in cents; 0 or missing means no limit. */
  readonly budget?: number;
}

export type PaymentMethodType = 'pix' | 'credito' | 'debito' | 'conta' | 'boleto' | 'dinheiro';

export const PAYMENT_METHOD_TYPE_LABELS: Readonly<Record<PaymentMethodType, string>> = {
  pix: 'Pix',
  credito: 'Cartão de crédito',
  debito: 'Cartão de débito',
  conta: 'Débito em conta',
  boleto: 'Boleto',
  dinheiro: 'Dinheiro',
};

/** "Luiz · Nubank", "Jéssica · Pix": who pays and how. */
export interface PaymentMethod {
  readonly id: string;
  readonly name: string;
  /** Whose card or account it is ("Luiz"); empty when shared. */
  readonly owner: string;
  readonly type: PaymentMethodType;
  readonly hue: CategoryHue;
}

export interface Installment {
  /** 8 in "08/18". */
  readonly current: number;
  /** 18 in "08/18". */
  readonly total: number;
}

export interface Transaction {
  readonly id: string;
  readonly kind: TransactionKind;
  readonly description: string;
  /** Whole cents, always positive; `kind` says which way it goes. */
  readonly amount: number;
  readonly status: TransactionStatus;
  /** The month it belongs to ("Mês" in the sheet): "2026-11". */
  readonly month: string;
  /** "Vencimento": "2026-11-10", or null when there is no due day. */
  readonly dueDate: string | null;
  /** The day it was paid or received; null while pending. */
  readonly paidAt: string | null;
  readonly nature: CostNature;
  readonly categoryId: string | null;
  readonly paymentMethodId: string | null;
  /** The fixed entry it came from, when launched by one. */
  readonly recurringId: string | null;
  /** The debt it pays (an installment or an extra payment), if any. */
  readonly debtId: string | null;
  readonly installment: Installment | null;
  readonly notes: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export type TransactionInput = Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>;

/**
 * "Despesas fixas" (and fixed receitas, like the salary): launched by itself into every month
 * from `startMonth`, until `endMonth` or the last installment.
 */
export interface RecurringRule {
  readonly id: string;
  readonly kind: TransactionKind;
  readonly description: string;
  readonly amount: number;
  readonly dueDay: number;
  readonly startMonth: string;
  readonly endMonth: string | null;
  /** Number of installments ("Parcela carro 08/18" → 18); null when it never ends by itself. */
  readonly installments: number | null;
  readonly categoryId: string | null;
  readonly paymentMethodId: string | null;
  /** The debt whose installments this rule launches, if any. */
  readonly debtId: string | null;
  readonly active: boolean;
  readonly notes: string;
  /** Months already launched: a launched entry the person deleted does not come back. */
  readonly launchedMonths: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export type RecurringRuleInput = Omit<
  RecurringRule,
  'id' | 'createdAt' | 'updatedAt' | 'launchedMonths'
>;

/** Columns of the Lançamentos table that the person can show or hide. */
export type TransactionColumn =
  | 'status'
  | 'kind'
  | 'category'
  | 'nature'
  | 'month'
  | 'dueDate'
  | 'paymentMethod'
  | 'installment'
  | 'notes';

export const TRANSACTION_COLUMNS: readonly { id: TransactionColumn; label: string }[] = [
  { id: 'status', label: 'Status' },
  { id: 'kind', label: 'Tipo' },
  { id: 'category', label: 'Categoria' },
  { id: 'nature', label: 'Fixa ou variável' },
  { id: 'month', label: 'Mês' },
  { id: 'dueDate', label: 'Vencimento' },
  { id: 'paymentMethod', label: 'Forma de pagamento' },
  { id: 'installment', label: 'Parcela' },
  { id: 'notes', label: 'Observações' },
];

export type TransactionGrouping = 'none' | 'dueDate' | 'category' | 'paymentMethod' | 'status';

export interface WalletSettings {
  /** Shown in the table on a large screen and as details on each card on a phone. */
  readonly visibleColumns: readonly TransactionColumn[];
  readonly grouping: TransactionGrouping;
  /** Launch fixed entries into the current and the next month by themselves. */
  readonly autoLaunchRecurring: boolean;
}

export const DEFAULT_WALLET_SETTINGS: WalletSettings = {
  visibleColumns: ['status', 'category', 'dueDate', 'paymentMethod', 'installment'],
  grouping: 'dueDate',
  autoLaunchRecurring: true,
};

/** One household's money, shared by its members (`wallets` in Supabase). */
export interface Wallet {
  readonly id: string;
  readonly name: string;
  readonly ownerId: string;
  readonly settings: Partial<WalletSettings>;
  readonly createdAt: string;
}

export type MemberRole = 'owner' | 'member';

/** Someone who sees and edits the wallet ("Luiz", "Jéssica"). */
export interface WalletMember {
  readonly walletId: string;
  readonly userId: string;
  readonly role: MemberRole;
  readonly email: string | null;
  readonly name: string | null;
  readonly joinedAt: string;
}

/** An invite to join a wallet, waiting for that e-mail to sign in and accept. */
export interface WalletInvite {
  readonly walletId: string;
  readonly email: string;
  readonly invitedBy: string | null;
  readonly invitedByName: string | null;
  readonly createdAt: string;
}

export type DebtStatus = 'ativa' | 'quitada';

/**
 * Money owed: a loan, a financing, a card installment plan, a friend. With an installment plan
 * (`installments`) a fixed rule launches each installment; extra payments are entries with
 * `debtId`. What is left is the total minus everything paid against it.
 */
export interface Debt {
  readonly id: string;
  readonly creditor: string;
  readonly description: string;
  /** What is owed in total, in cents (the sum of the installments when there is a plan). */
  readonly totalAmount: number;
  /** Monthly interest in percent (2.5 = 2,5% a.m.), informative; null when unknown. */
  readonly interestRate: number | null;
  readonly startMonth: string;
  readonly status: DebtStatus;
  readonly categoryId: string | null;
  readonly paymentMethodId: string | null;
  readonly notes: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export type DebtInput = Omit<Debt, 'id' | 'createdAt' | 'updatedAt'>;

/** How a debt stands today, computed from its entries. */
export interface DebtProgress {
  readonly debt: Debt;
  readonly paid: number;
  readonly remaining: number;
  /** 0–100. */
  readonly percent: number;
  readonly paidInstallments: number;
  readonly totalInstallments: number | null;
  readonly installmentAmount: number | null;
  /** The month of the last pending installment ("2027-09"), when there is a plan. */
  readonly lastMonth: string | null;
  readonly overdueCount: number;
}

/** `mes`…`ano` are calendar periods; `seis-meses` is six months from `index` (a month). */
export type PeriodKind = 'mes' | 'trimestre' | 'semestre' | 'ano' | 'seis-meses';

/**
 * A month, quarter, half or year: `index` is the month (0–11), quarter (0–3) or half (0–1);
 * for `seis-meses` it is the first month (0–11).
 */
export interface Period {
  readonly kind: PeriodKind;
  readonly year: number;
  readonly index: number;
}

export interface CategoryTotal {
  readonly categoryId: string | null;
  readonly total: number;
  /** Share of all despesas (or receitas) of the period, 0–1. */
  readonly share: number;
  readonly count: number;
}

export interface MonthTotal {
  readonly month: string;
  readonly income: number;
  readonly expense: number;
}

export interface PeriodSummary {
  readonly income: number;
  readonly incomeReceived: number;
  readonly incomePending: number;
  readonly expense: number;
  readonly expensePaid: number;
  readonly expensePending: number;
  /** Receitas minus despesas, everything counted. */
  readonly balance: number;
  /** What already moved: received minus paid. */
  readonly realizedBalance: number;
  readonly fixedExpense: number;
  readonly variableExpense: number;
  readonly overdueCount: number;
  readonly overdueAmount: number;
  readonly expenseByCategory: readonly CategoryTotal[];
  readonly incomeByCategory: readonly CategoryTotal[];
  readonly byMonth: readonly MonthTotal[];
}

export type InsightTone = 'info' | 'warning' | 'success';

export interface Insight {
  readonly id: string;
  readonly tone: InsightTone;
  readonly title: string;
  readonly message: string;
}

/** The hues as swatch options, for `enr-swatch-picker`. */
export const CATEGORY_HUE_OPTIONS: readonly { value: CategoryHue; label: string; color: string }[] =
  CATEGORY_HUES.map((hue) => ({
    value: hue,
    label: CATEGORY_HUE_LABELS[hue],
    color: hueColor(hue),
  }));
