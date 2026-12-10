import type {
  Category,
  Debt,
  PaymentMethod,
  RecurringRule,
  Transaction,
  Wallet,
  WalletMember,
} from '../models/finance.model';
import { DEFAULT_WALLET_SETTINGS } from '../models/finance.model';
import { addMonths, currentMonthKey, dayInMonth, daysUntil } from '../utils/period.utils';

export const DEMO_UID = 'demo-user';
export const DEMO_WALLET_ID = 'demo-wallet';

/** Everything the demo keeps in the browser, table by table. */
export interface DemoStore {
  wallet: Wallet;
  categories: Category[];
  payment_methods: PaymentMethod[];
  recurring_rules: RecurringRule[];
  transactions: Transaction[];
  debts: Debt[];
  wallet_members: WalletMember[];
}

const CAR_DEBT_ID = 'divida-carro';
const LOAN_DEBT_ID = 'divida-emprestimo';

/** The categories every new wallet starts with; the person renames, adds or removes later. */
export const DEFAULT_CATEGORIES: readonly Omit<Category, 'id'>[] = [
  { name: 'Moradia', kind: 'despesa', hue: 'teal', budget: 0 },
  { name: 'Mercado', kind: 'despesa', hue: 'lime', budget: 0 },
  { name: 'Assinaturas', kind: 'despesa', hue: 'violet', budget: 0 },
  { name: 'Transporte', kind: 'despesa', hue: 'blue', budget: 0 },
  { name: 'Cartão de crédito', kind: 'despesa', hue: 'indigo', budget: 0 },
  { name: 'Seguros', kind: 'despesa', hue: 'cyan', budget: 0 },
  { name: 'Saúde', kind: 'despesa', hue: 'red', budget: 0 },
  { name: 'Beleza e cuidados', kind: 'despesa', hue: 'pink', budget: 0 },
  { name: 'Lazer', kind: 'despesa', hue: 'orange', budget: 0 },
  { name: 'Educação', kind: 'despesa', hue: 'grape', budget: 0 },
  { name: 'Dívidas e empréstimos', kind: 'despesa', hue: 'yellow', budget: 0 },
  { name: 'Outros', kind: 'despesa', hue: 'gray', budget: 0 },
  { name: 'Salário', kind: 'receita', hue: 'teal', budget: 0 },
  { name: 'Renda extra', kind: 'receita', hue: 'yellow', budget: 0 },
];

/** Category ids are stable slugs, so the demo and the defaults can point at them. */
export function categorySlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

interface DemoFixed {
  description: string;
  amount: number;
  day: number;
  category: string;
  method: string;
  kind?: 'despesa' | 'receita';
  /** First installment month offset (from the first demo month) and total, for "Parcela carro". */
  installments?: { firstNumber: number; total: number };
}

const DEMO_METHODS: readonly Omit<PaymentMethod, 'id'>[] = [
  { name: 'Pix', owner: 'Luiz', type: 'pix', hue: 'teal' },
  { name: 'Nubank', owner: 'Luiz', type: 'credito', hue: 'violet' },
  { name: 'Itaú', owner: 'Luiz', type: 'credito', hue: 'orange' },
  { name: 'Porto', owner: 'Luiz', type: 'credito', hue: 'blue' },
  { name: 'Pix', owner: 'Jéssica', type: 'pix', hue: 'cyan' },
  { name: 'Nubank', owner: 'Jéssica', type: 'credito', hue: 'grape' },
];

function methodId(owner: string, name: string): string {
  return categorySlug(`${owner}-${name}`);
}

const FIXED: readonly DemoFixed[] = [
  {
    description: 'Salário',
    amount: 891_728,
    day: 5,
    category: 'Salário',
    method: 'Luiz-Itaú',
    kind: 'receita',
  },
  {
    description: 'Salário Jéssica',
    amount: 550_000,
    day: 5,
    category: 'Salário',
    method: 'Jéssica-Pix',
    kind: 'receita',
  },
  { description: 'Água', amount: 10_500, day: 7, category: 'Moradia', method: 'Luiz-Pix' },
  { description: 'Energia', amount: 22_000, day: 7, category: 'Moradia', method: 'Luiz-Pix' },
  { description: 'Internet', amount: 11_990, day: 12, category: 'Moradia', method: 'Luiz-Nubank' },
  {
    description: 'YouTube Premium',
    amount: 5_200,
    day: 10,
    category: 'Assinaturas',
    method: 'Jéssica-Nubank',
  },
  {
    description: 'Crunchyroll',
    amount: 2_000,
    day: 3,
    category: 'Assinaturas',
    method: 'Luiz-Nubank',
  },
  { description: 'Netflix', amount: 7_300, day: 5, category: 'Assinaturas', method: 'Luiz-Nubank' },
  {
    description: 'Google One · AI Pro + Backup',
    amount: 9_700,
    day: 5,
    category: 'Assinaturas',
    method: 'Luiz-Nubank',
  },
  {
    description: 'Seguro de vida',
    amount: 3_000,
    day: 18,
    category: 'Seguros',
    method: 'Luiz-Nubank',
  },
  {
    description: 'Porto · Seguro Song Plus',
    amount: 40_900,
    day: 3,
    category: 'Seguros',
    method: 'Luiz-Porto',
  },
  {
    description: 'Unha',
    amount: 10_000,
    day: 10,
    category: 'Beleza e cuidados',
    method: 'Jéssica-Pix',
  },
  {
    description: 'Sobrancelha',
    amount: 7_000,
    day: 10,
    category: 'Beleza e cuidados',
    method: 'Jéssica-Pix',
  },
  {
    description: 'Parcela carro',
    amount: 339_054,
    day: 6,
    category: 'Transporte',
    method: 'Luiz-Itaú',
    installments: { firstNumber: 5, total: 18 },
  },
];

/** Variable entries per month (oldest first): the card bill grows, so the tips have news. */
const VARIABLE: readonly {
  description: string;
  category: string;
  method: string;
  day: number;
  amounts: readonly number[];
}[] = [
  {
    description: 'Fatura Itaú',
    category: 'Cartão de crédito',
    method: 'Luiz-Itaú',
    day: 3,
    amounts: [812_000, 846_500, 905_300, 1_173_800],
  },
  {
    description: 'Mercado do mês',
    category: 'Mercado',
    method: 'Luiz-Nubank',
    day: 15,
    amounts: [128_000, 141_250, 119_870, 162_340],
  },
  {
    description: 'Combustível',
    category: 'Transporte',
    method: 'Luiz-Nubank',
    day: 20,
    amounts: [38_000, 41_500, 36_200, 44_800],
  },
  {
    description: 'Restaurantes',
    category: 'Lazer',
    method: 'Jéssica-Nubank',
    day: 22,
    amounts: [32_000, 28_400, 39_900, 61_300],
  },
  {
    description: 'Farmácia',
    category: 'Saúde',
    method: 'Jéssica-Pix',
    day: 12,
    amounts: [8_900, 15_400, 6_700, 12_100],
  },
];

/**
 * The demo household: four months of entries up to this month, with the fixed entries as
 * rules, so the next month is launched by the app itself. Months before this one are paid;
 * this month is paid up to a few days ago, with one bill left overdue.
 */
export function buildDemoStore(today = new Date()): DemoStore {
  const now = today.toISOString();
  const current = currentMonthKey(today);
  const months = [-3, -2, -1, 0].map((offset) => addMonths(current, offset));
  const categories: Category[] = DEFAULT_CATEGORIES.map((c) => ({
    id: categorySlug(c.name),
    ...c,
  }));
  const methods: PaymentMethod[] = DEMO_METHODS.map((m) => ({
    id: methodId(m.owner, m.name),
    ...m,
  }));

  const rules: RecurringRule[] = FIXED.map((f, index) => {
    const id = `fixa-${index + 1}`;
    const startMonth = f.installments
      ? addMonths(months[0], -(f.installments.firstNumber - 1))
      : months[0];
    const rule: Omit<RecurringRule, 'id'> = {
      kind: f.kind ?? 'despesa',
      description: f.description,
      amount: f.amount,
      dueDay: f.day,
      startMonth,
      endMonth: null,
      installments: f.installments?.total ?? null,
      categoryId: categorySlug(f.category),
      paymentMethodId: categorySlug(f.method),
      debtId: f.installments ? CAR_DEBT_ID : null,
      active: true,
      notes: '',
      launchedMonths: months,
      createdAt: now,
      updatedAt: now,
    };
    return { id, ...rule };
  });

  const transactions: Transaction[] = [];
  const push = (t: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => {
    const dueSoonOrLater = t.dueDate ? daysUntil(t.dueDate, today) > -4 : false;
    const isPast = t.month < current;
    // This month's "Fatura Itaú" stays pending past its day: the overdue tip shows it.
    const overdueOnPurpose = t.month === current && t.description === 'Fatura Itaú';
    const paid = isPast || (!dueSoonOrLater && !overdueOnPurpose);
    transactions.push({
      id: `t-${transactions.length + 1}`,
      ...t,
      status: paid ? 'pago' : 'pendente',
      paidAt: paid ? t.dueDate : null,
      createdAt: now,
      updatedAt: now,
    });
  };

  months.forEach((month, monthIndex) => {
    FIXED.forEach((f, index) => {
      const number = f.installments ? f.installments.firstNumber + monthIndex : null;
      push({
        kind: f.kind ?? 'despesa',
        description: f.description,
        amount: f.amount,
        status: 'pendente',
        month,
        dueDate: dayInMonth(month, f.day),
        paidAt: null,
        nature: 'fixa',
        categoryId: categorySlug(f.category),
        paymentMethodId: categorySlug(f.method),
        recurringId: `fixa-${index + 1}`,
        debtId: f.installments ? CAR_DEBT_ID : null,
        installment:
          number && f.installments ? { current: number, total: f.installments.total } : null,
        notes: '',
      });
    });
    VARIABLE.forEach((v) => {
      push({
        kind: 'despesa',
        description: v.description,
        amount: v.amounts[monthIndex],
        status: 'pendente',
        month,
        dueDate: dayInMonth(month, v.day),
        paidAt: null,
        nature: 'variavel',
        categoryId: categorySlug(v.category),
        paymentMethodId: categorySlug(v.method),
        recurringId: null,
        debtId: null,
        installment: null,
        notes: '',
      });
    });
  });

  // A personal loan without installments: paid down when there is money left.
  push({
    kind: 'despesa',
    description: 'Amortização empréstimo',
    amount: 150_000,
    status: 'pago',
    month: months[2],
    dueDate: dayInMonth(months[2], 25),
    paidAt: null,
    nature: 'variavel',
    categoryId: categorySlug('Dívidas e empréstimos'),
    paymentMethodId: categorySlug('Luiz-Pix'),
    recurringId: null,
    debtId: LOAN_DEBT_ID,
    installment: null,
    notes: '',
  });

  const carRule = rules.find((r) => r.debtId === CAR_DEBT_ID);
  const debts: Debt[] = [
    {
      id: CAR_DEBT_ID,
      creditor: 'Itaú',
      description: 'Financiamento do carro',
      // What was still owed when the app started tracking it: installments 5 to 18.
      totalAmount: 339_054 * 14,
      interestRate: 1.49,
      startMonth: carRule?.startMonth ?? months[0],
      status: 'ativa',
      categoryId: categorySlug('Transporte'),
      paymentMethodId: categorySlug('Luiz-Itaú'),
      notes: '',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: LOAN_DEBT_ID,
      creditor: 'Nubank',
      description: 'Empréstimo pessoal',
      totalAmount: 600_000,
      interestRate: 3.2,
      startMonth: months[1],
      status: 'ativa',
      categoryId: categorySlug('Dívidas e empréstimos'),
      paymentMethodId: categorySlug('Luiz-Pix'),
      notes: 'Pagar quando sobrar no mês',
      createdAt: now,
      updatedAt: now,
    },
  ];

  return {
    wallet: {
      id: DEMO_WALLET_ID,
      name: 'Casa Luiz e Jéssica',
      ownerId: DEMO_UID,
      settings: DEFAULT_WALLET_SETTINGS,
      createdAt: now,
    },
    categories,
    payment_methods: methods,
    recurring_rules: rules,
    transactions,
    debts,
    wallet_members: [
      {
        walletId: DEMO_WALLET_ID,
        userId: DEMO_UID,
        role: 'owner',
        email: 'demo@enriquece.ai',
        name: 'Visitante',
        joinedAt: now,
      },
    ],
  };
}
