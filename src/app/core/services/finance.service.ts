import { Injectable, Signal, computed, effect, inject, signal, untracked } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Observable, catchError, from, map, of, switchMap } from 'rxjs';
import { AuthService } from './auth.service';
import { FinanceBackend, type FinanceTable, type FinanceTables } from '../data/finance-backend';
import {
  DEFAULT_WALLET_SETTINGS,
  type Category,
  type Debt,
  type DebtInput,
  type PaymentMethod,
  type RecurringRule,
  type RecurringRuleInput,
  type Transaction,
  type TransactionInput,
  type TransactionStatus,
  type WalletInvite,
  type WalletMember,
  type WalletSettings,
} from '../models/finance.model';
import {
  addMonths,
  currentMonthKey,
  dayInMonth,
  pendingRecurringEntries,
  recurringEntry,
  splitPaymentMethodName,
  toDayString,
  type ImportedRow,
} from '../utils';

type WithoutId<T> = Omit<T, 'id'>;

/** A new debt and, when it has one, its installment plan (launched as a fixed rule). */
export interface DebtPlan {
  readonly installments: number;
  readonly installmentAmount: number;
  readonly dueDay: number;
  /** The installment the plan is at now (8 when "08/18" is the next to pay). */
  readonly nextInstallment: number;
}

/**
 * The household's money: one wallet with its entries, fixed entries, debts, categories,
 * payment methods and people, followed live. Pages read the signals and call the methods;
 * nothing else talks to the backend (Supabase, or the browser in the demo).
 */
@Injectable({ providedIn: 'root' })
export class FinanceService {
  private readonly auth = inject(AuthService);
  private readonly backend = inject(FinanceBackend);

  private readonly _walletId = signal<string | null>(null);
  /** The wallet on screen; null until it is known (or when signed out). */
  readonly walletId = this._walletId.asReadonly();
  /** Set when the wallet could not be opened (offline, permissions). */
  readonly loadError = signal<string | null>(null);

  private walletFor: string | null = null;
  private readonly resolveWallet = effect(() => {
    const user = this.auth.currentUser();
    const uid = user && !user.isAnonymous ? user.uid : null;
    if (uid === this.walletFor) return;
    this.walletFor = uid;
    this._walletId.set(null);
    if (!uid) return;
    untracked(() => {
      this.backend
        .ensureWallet()
        .then((id) => {
          if (this.walletFor === uid) this._walletId.set(id);
          this.loadError.set(null);
        })
        .catch((error: unknown) => {
          console.error('Could not open the wallet', error);
          this.loadError.set('Não deu para abrir sua carteira. Verifique a conexão e recarregue.');
        });
    });
  });

  readonly wallet = toSignal(
    toObservable(this._walletId).pipe(
      switchMap((id) =>
        id ? this.backend.watchWallet(id).pipe(catchError(() => of(null))) : of(null),
      ),
    ),
    { initialValue: null },
  );

  readonly settings = computed<WalletSettings>(() => ({
    ...DEFAULT_WALLET_SETTINGS,
    ...(this.wallet()?.settings ?? {}),
  }));

  readonly categories = this.watch('categories', (a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  readonly paymentMethods = this.watch('payment_methods', (a, b) =>
    `${a.owner} ${a.name}`.localeCompare(`${b.owner} ${b.name}`, 'pt-BR'),
  );
  readonly recurringRules = this.watch('recurring_rules', (a, b) =>
    a.dueDay === b.dueDay
      ? a.description.localeCompare(b.description, 'pt-BR')
      : a.dueDay - b.dueDay,
  );
  readonly transactions = this.watch('transactions', compareTransactions);
  readonly debts = this.watch('debts', (a, b) => a.creditor.localeCompare(b.creditor, 'pt-BR'));

  readonly members = this.follow<WalletMember[]>((id) => this.backend.watchMembers(id));
  readonly invites = this.follow<WalletInvite[]>((id) => this.backend.watchInvites(id));
  /** Invites to other households waiting for my e-mail. */
  readonly myInvites = toSignal(
    toObservable(this.auth.currentUser).pipe(
      switchMap((user) =>
        user?.email && !this.auth.isDemo()
          ? this.backend.watchMyInvites(user.email).pipe(catchError(() => of([])))
          : of([] as WalletInvite[]),
      ),
      map((list) => list.filter((invite) => invite.walletId !== this._walletId())),
    ),
    { initialValue: [] as WalletInvite[] },
  );

  /** True once the entries arrived (an empty wallet included). */
  readonly ready = computed(() => this.transactions() !== null && this.categories() !== null);

  readonly categoryById = computed(
    () => new Map((this.categories() ?? []).map((c) => [c.id, c] as const)),
  );
  readonly paymentMethodById = computed(
    () => new Map((this.paymentMethods() ?? []).map((m) => [m.id, m] as const)),
  );
  readonly isOwner = computed(() => this.wallet()?.ownerId === this.auth.currentUser()?.uid);

  /** "Luiz · Nubank"; just the name when it has no owner. */
  paymentMethodLabel(id: string | null): string {
    const method = id ? this.paymentMethodById().get(id) : undefined;
    if (!method) return '';
    return method.owner ? `${method.owner} · ${method.name}` : method.name;
  }

  private launching = false;
  private readonly autoLaunchEffect = effect(() => {
    const rules = this.recurringRules();
    const transactions = this.transactions();
    const settings = this.settings();
    const walletId = this._walletId();
    if (!rules || !transactions || !walletId || !settings.autoLaunchRecurring || this.launching) {
      return;
    }
    const current = currentMonthKey();
    const entries = pendingRecurringEntries(rules, transactions, current, addMonths(current, 1));
    if (entries.length === 0) return;
    this.launching = true;
    void untracked(() => this.launch(walletId, entries))
      .catch((error: unknown) => console.error('Could not launch the fixed entries', error))
      .finally(() => (this.launching = false));
  });

  // ---- Entries ----

  async saveTransaction(input: TransactionInput, id?: string): Promise<string> {
    const walletId = this.requireWallet();
    const now = new Date().toISOString();
    const data = { ...input, paidAt: paidAtFor(input.status, input.paidAt), updatedAt: now };
    if (id) {
      await this.backend.update('transactions', id, data);
      return id;
    }
    const [created] = await this.backend.insert('transactions', walletId, [data]);
    return created;
  }

  /** Pago / pendente with one tap: the paid day is today. */
  async setStatus(transaction: Transaction, status: TransactionStatus): Promise<void> {
    this.requireWallet();
    await this.backend.update('transactions', transaction.id, {
      status,
      paidAt: paidAtFor(status, null),
      updatedAt: new Date().toISOString(),
    });
  }

  async deleteTransaction(id: string): Promise<void> {
    this.requireWallet();
    await this.backend.remove('transactions', id);
  }

  /** A copy of an entry in the next month, pending, same due day. */
  async duplicateToNextMonth(transaction: Transaction): Promise<string> {
    const month = addMonths(transaction.month, 1);
    const day = transaction.dueDate ? Number(transaction.dueDate.slice(8, 10)) : null;
    const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = transaction;
    return this.saveTransaction({
      ...rest,
      month,
      dueDate: day ? dayInMonth(month, day) : null,
      status: 'pendente',
      paidAt: null,
      recurringId: null,
      installment: transaction.installment
        ? {
            current: Math.min(transaction.installment.current + 1, transaction.installment.total),
            total: transaction.installment.total,
          }
        : null,
    });
  }

  // ---- Fixed entries ----

  /**
   * Saves a fixed entry. When it changes, the pending entries it already launched from this
   * month on follow (amount, description, category, payment, due day); paid ones keep history.
   */
  async saveRecurringRule(input: RecurringRuleInput, id?: string): Promise<string> {
    const walletId = this.requireWallet();
    const now = new Date().toISOString();
    if (!id) {
      const [created] = await this.backend.insert('recurring_rules', walletId, [
        { ...input, launchedMonths: [] },
      ]);
      return created;
    }
    const current = currentMonthKey();
    const rule = (this.recurringRules() ?? []).find((r) => r.id === id);
    await this.backend.update('recurring_rules', id, { ...input, updatedAt: now });
    if (!rule) return id;
    const updated: RecurringRule = { ...rule, ...input };
    const followers = (this.transactions() ?? []).filter(
      (t) => t.recurringId === id && t.status === 'pendente' && t.month >= current,
    );
    for (const entry of followers) {
      const fresh = recurringEntry(updated, entry.month);
      if (!fresh) {
        await this.backend.remove('transactions', entry.id);
        continue;
      }
      await this.backend.update('transactions', entry.id, {
        description: fresh.description,
        amount: fresh.amount,
        dueDate: fresh.dueDate,
        categoryId: fresh.categoryId,
        paymentMethodId: fresh.paymentMethodId,
        installment: fresh.installment,
        kind: fresh.kind,
        debtId: fresh.debtId,
        updatedAt: now,
      });
    }
    return id;
  }

  /** Stops a fixed entry; its pending entries from this month on go too, paid ones stay. */
  async deleteRecurringRule(id: string): Promise<void> {
    this.requireWallet();
    await this.removePendingOf((t) => t.recurringId === id);
    await this.backend.remove('recurring_rules', id);
  }

  /** Launches the fixed entries of a month now (the "Lançar" button), even with auto-launch off. */
  async launchMonth(month: string): Promise<number> {
    const walletId = this.requireWallet();
    const entries = pendingRecurringEntries(
      this.recurringRules() ?? [],
      this.transactions() ?? [],
      month,
      month,
    );
    return entries.length > 0 ? this.launch(walletId, entries) : 0;
  }

  // ---- Debts ----

  /**
   * Saves a debt. A new one with a plan gets a fixed rule that launches its installments
   * (numbered from `nextInstallment`), linked to the debt so each one counts as paid down.
   */
  async saveDebt(input: DebtInput, plan: DebtPlan | null, id?: string): Promise<string> {
    const walletId = this.requireWallet();
    const now = new Date().toISOString();
    if (id) {
      await this.backend.update('debts', id, { ...input, updatedAt: now });
      const rule = (this.recurringRules() ?? []).find((r) => r.debtId === id);
      if (rule) {
        await this.saveRecurringRule(
          {
            ...stripRule(rule),
            description: debtLabel(input),
            categoryId: input.categoryId,
            paymentMethodId: input.paymentMethodId,
            active: input.status === 'ativa',
          },
          rule.id,
        );
      }
      return id;
    }
    const [debtId] = await this.backend.insert('debts', walletId, [input]);
    if (plan) {
      const current = currentMonthKey();
      await this.saveRecurringRule({
        kind: 'despesa',
        description: debtLabel(input),
        amount: plan.installmentAmount,
        dueDay: plan.dueDay,
        startMonth: addMonths(current, -(plan.nextInstallment - 1)),
        endMonth: null,
        installments: plan.installments,
        categoryId: input.categoryId,
        paymentMethodId: input.paymentMethodId,
        debtId,
        active: true,
        notes: '',
      });
    }
    return debtId;
  }

  /** An extra payment ("amortização"), paid today, counted against the debt. */
  async payDebt(debt: Debt, amount: number): Promise<string> {
    const today = toDayString(new Date());
    return this.saveTransaction({
      kind: 'despesa',
      description: `Amortização · ${debt.creditor}`,
      amount,
      status: 'pago',
      month: currentMonthKey(),
      dueDate: today,
      paidAt: today,
      nature: 'variavel',
      categoryId: debt.categoryId,
      paymentMethodId: debt.paymentMethodId,
      recurringId: null,
      debtId: debt.id,
      installment: null,
      notes: '',
    });
  }

  /** Marks a debt as paid off: its plan stops and the installments still pending go away. */
  async settleDebt(debt: Debt): Promise<void> {
    await this.removePendingOf((t) => t.debtId === debt.id && t.recurringId !== null);
    const rule = (this.recurringRules() ?? []).find((r) => r.debtId === debt.id);
    if (rule) await this.backend.update('recurring_rules', rule.id, { active: false });
    await this.backend.update('debts', debt.id, {
      status: 'quitada',
      updatedAt: new Date().toISOString(),
    });
  }

  /** Deletes a debt and its plan; pending installments go, paid entries stay as history. */
  async deleteDebt(debt: Debt): Promise<void> {
    this.requireWallet();
    await this.removePendingOf((t) => t.debtId === debt.id && t.recurringId !== null);
    await this.backend.remove('debts', debt.id);
  }

  // ---- Categories and payment methods ----

  async saveCategory(input: WithoutId<Category>, id?: string): Promise<void> {
    const walletId = this.requireWallet();
    const data = { ...input, budget: input.budget ?? 0 };
    if (id) await this.backend.update('categories', id, data);
    else await this.backend.insert('categories', walletId, [data]);
  }

  async deleteCategory(id: string): Promise<void> {
    this.requireWallet();
    await this.backend.remove('categories', id);
  }

  async savePaymentMethod(input: WithoutId<PaymentMethod>, id?: string): Promise<void> {
    const walletId = this.requireWallet();
    if (id) await this.backend.update('payment_methods', id, { ...input });
    else await this.backend.insert('payment_methods', walletId, [{ ...input }]);
  }

  async deletePaymentMethod(id: string): Promise<void> {
    this.requireWallet();
    await this.backend.remove('payment_methods', id);
  }

  async updateSettings(changes: Partial<WalletSettings>): Promise<void> {
    await this.backend.updateWallet(this.requireWallet(), {
      settings: { ...this.settings(), ...changes },
    });
  }

  /**
   * Brings entries from the Notion CSV: the payment methods it names are created when missing
   * ("Luiz - NuBank" → Luiz · NuBank), then every entry is added in batches.
   */
  async importEntries(rows: readonly ImportedRow[]): Promise<number> {
    const walletId = this.requireWallet();
    const methodIds = new Map<string, string>();
    for (const method of this.paymentMethods() ?? []) {
      methodIds.set(normalizeName(`${method.owner} ${method.name}`), method.id);
      if (!method.owner) methodIds.set(normalizeName(method.name), method.id);
    }
    for (const row of rows) {
      if (!row.paymentMethod) continue;
      const { owner, name } = splitPaymentMethodName(row.paymentMethod);
      const key = normalizeName(`${owner} ${name}`);
      if (methodIds.has(key)) continue;
      const lower = name.toLowerCase();
      const type = lower.includes('pix')
        ? 'pix'
        : lower.includes('boleto')
          ? 'boleto'
          : lower.includes('dinheiro')
            ? 'dinheiro'
            : 'credito';
      const [id] = await this.backend.insert('payment_methods', walletId, [
        { name, owner, type, hue: 'blue' },
      ]);
      methodIds.set(key, id);
    }
    const now = new Date().toISOString();
    const entries = rows.map((row) => {
      const { owner, name } = splitPaymentMethodName(row.paymentMethod);
      return {
        ...row.entry,
        categoryId: null,
        paymentMethodId: row.paymentMethod
          ? (methodIds.get(normalizeName(`${owner} ${name}`)) ?? null)
          : null,
        createdAt: now,
        updatedAt: now,
      };
    });
    for (let i = 0; i < entries.length; i += 200) {
      await this.backend.insert('transactions', walletId, entries.slice(i, i + 200));
    }
    return entries.length;
  }

  async renameWallet(name: string): Promise<void> {
    await this.backend.updateWallet(this.requireWallet(), { name });
  }

  // ---- People ----

  async invite(email: string): Promise<void> {
    await this.backend.invite(this.requireWallet(), email, this.auth.displayName());
  }

  async cancelInvite(email: string): Promise<void> {
    await this.backend.cancelInvite(this.requireWallet(), email);
  }

  async removeMember(userId: string): Promise<void> {
    await this.backend.removeMember(this.requireWallet(), userId);
  }

  /** Joins the household of an invite; the app then shows that wallet. */
  async acceptInvite(invite: WalletInvite): Promise<void> {
    const id = await this.backend.acceptInvite(invite.walletId);
    this._walletId.set(id);
  }

  // ---- Internals ----

  private requireWallet(): string {
    const id = this._walletId();
    if (!id) throw new Error('Entre na sua conta para salvar.');
    return id;
  }

  private async removePendingOf(match: (t: Transaction) => boolean): Promise<void> {
    const current = currentMonthKey();
    const pending = (this.transactions() ?? []).filter(
      (t) => match(t) && t.status === 'pendente' && t.month >= current,
    );
    for (const entry of pending) await this.backend.remove('transactions', entry.id);
  }

  private watch<K extends FinanceTable>(
    table: K,
    compare: (a: FinanceTables[K], b: FinanceTables[K]) => number,
  ): Signal<FinanceTables[K][] | null> {
    return this.follow((id) =>
      this.backend.watch(table, id).pipe(map((rows) => [...rows].sort(compare))),
    );
  }

  private follow<T>(source: (walletId: string) => Observable<T>): Signal<T | null> {
    return toSignal(
      toObservable(this._walletId).pipe(
        switchMap((id) =>
          id
            ? source(id).pipe(
                catchError((error: unknown) => {
                  console.error('Could not read the wallet', error);
                  return from([null]);
                }),
              )
            : of(null),
        ),
      ),
      { initialValue: null },
    );
  }

  private async launch(walletId: string, entries: readonly TransactionInput[]): Promise<number> {
    const now = new Date().toISOString();
    const inserted = await this.backend.insertLaunched(
      walletId,
      entries.map((entry) => ({ ...entry, createdAt: now, updatedAt: now })),
    );
    const monthsByRule = new Map<string, string[]>();
    for (const entry of entries) {
      if (!entry.recurringId) continue;
      monthsByRule.set(entry.recurringId, [
        ...(monthsByRule.get(entry.recurringId) ?? []),
        entry.month,
      ]);
    }
    for (const [ruleId, months] of monthsByRule) {
      const rule = (this.recurringRules() ?? []).find((r) => r.id === ruleId);
      const launched = [...new Set([...(rule?.launchedMonths ?? []), ...months])].sort();
      await this.backend.update('recurring_rules', ruleId, { launchedMonths: launched });
    }
    return inserted;
  }
}

function normalizeName(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function paidAtFor(status: TransactionStatus, current: string | null): string | null {
  if (status === 'pendente') return null;
  return current ?? toDayString(new Date());
}

/** "Itaú · Financiamento do carro", or just the creditor. */
export function debtLabel(debt: Pick<Debt, 'creditor' | 'description'>): string {
  return debt.description ? `${debt.description} · ${debt.creditor}` : debt.creditor;
}

function stripRule(rule: RecurringRule): RecurringRuleInput {
  const { id: _id, createdAt: _c, updatedAt: _u, launchedMonths: _l, ...input } = rule;
  return input;
}

/** By due day (no due day last), then by description. */
function compareTransactions(a: Transaction, b: Transaction): number {
  const dayA = a.dueDate ?? `${a.month}-99`;
  const dayB = b.dueDate ?? `${b.month}-99`;
  if (dayA !== dayB) return dayA < dayB ? -1 : 1;
  return a.description.localeCompare(b.description, 'pt-BR');
}
