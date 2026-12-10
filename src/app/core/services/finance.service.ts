import { Injectable, Signal, computed, effect, inject, untracked } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, switchMap } from 'rxjs';
import { AuthService } from './auth.service';
import { FirestoreGateway } from './firestore.gateway';
import {
  DEFAULT_WALLET_SETTINGS,
  type Category,
  type PaymentMethod,
  type RecurringRule,
  type RecurringRuleInput,
  type Transaction,
  type TransactionInput,
  type TransactionStatus,
  type Wallet,
  type WalletSettings,
} from '../models/finance.model';
import { DEFAULT_CATEGORIES, categorySlug } from '../demo/demo-data';
import {
  addMonths,
  currentMonthKey,
  dayInMonth,
  pendingRecurringEntries,
  recurringEntry,
  toDayString,
} from '../utils';

type WithoutId<T> = Omit<T, 'id'>;

/**
 * The household's money: one wallet (`wallets/{uid}`) with its entries, fixed entries,
 * categories and payment methods, followed live. Pages read the signals and call the
 * methods; nothing else talks to Firestore about money.
 */
@Injectable({ providedIn: 'root' })
export class FinanceService {
  private readonly auth = inject(AuthService);
  private readonly gateway = inject(FirestoreGateway);

  /** The wallet of the person signed in; a shared wallet can point here later. */
  readonly walletId = computed(() => {
    const user = this.auth.currentUser();
    return user && !user.isAnonymous ? user.uid : null;
  });
  private readonly walletPath = computed(() => {
    const id = this.walletId();
    return id ? `wallets/${id}` : null;
  });

  readonly wallet = toSignal(
    toObservable(this.walletPath).pipe(
      switchMap((path) =>
        path
          ? this.gateway.docSnapshot<WithoutId<Wallet>>(path).pipe(catchError(() => of(null)))
          : of(null),
      ),
    ),
    { initialValue: null },
  );

  readonly settings = computed<WalletSettings>(() => ({
    ...DEFAULT_WALLET_SETTINGS,
    ...(this.wallet()?.settings ?? {}),
  }));

  readonly categories = this.watch<Category>('categories', (a, b) =>
    a.name.localeCompare(b.name, 'pt-BR'),
  );
  readonly paymentMethods = this.watch<PaymentMethod>('paymentMethods', (a, b) =>
    `${a.owner} ${a.name}`.localeCompare(`${b.owner} ${b.name}`, 'pt-BR'),
  );
  readonly recurringRules = this.watch<RecurringRule>('recurring', (a, b) =>
    a.dueDay === b.dueDay
      ? a.description.localeCompare(b.description, 'pt-BR')
      : a.dueDay - b.dueDay,
  );
  readonly transactions = this.watch<Transaction>('transactions', compareTransactions);

  /** True once the entries arrived (an empty wallet included). */
  readonly ready = computed(() => this.transactions() !== null && this.categories() !== null);

  readonly categoryById = computed(
    () => new Map((this.categories() ?? []).map((c) => [c.id, c] as const)),
  );
  readonly paymentMethodById = computed(
    () => new Map((this.paymentMethods() ?? []).map((m) => [m.id, m] as const)),
  );

  /** "Luiz · Nubank"; just the name when it has no owner. */
  paymentMethodLabel(id: string | null): string {
    const method = id ? this.paymentMethodById().get(id) : undefined;
    if (!method) return '';
    return method.owner ? `${method.owner} · ${method.name}` : method.name;
  }

  private ensuredFor: string | null = null;
  private readonly ensureWalletEffect = effect(() => {
    const path = this.walletPath();
    const id = this.walletId();
    if (!path || !id || this.ensuredFor === id) return;
    this.ensuredFor = id;
    void untracked(() => this.ensureWallet(path, id)).catch((error: unknown) =>
      console.error('Could not prepare the wallet', error),
    );
  });

  private launching = false;
  private readonly autoLaunchEffect = effect(() => {
    const rules = this.recurringRules();
    const transactions = this.transactions();
    const settings = this.settings();
    const path = this.walletPath();
    if (!rules || !transactions || !path || !settings.autoLaunchRecurring || this.launching) return;
    const current = currentMonthKey();
    const entries = pendingRecurringEntries(rules, transactions, current, addMonths(current, 1));
    if (entries.length === 0) return;
    this.launching = true;
    void untracked(() => this.launch(path, entries))
      .catch((error: unknown) => console.error('Could not launch the fixed entries', error))
      .finally(() => (this.launching = false));
  });

  // ---- Entries ----

  async saveTransaction(input: TransactionInput, id?: string): Promise<string> {
    const path = this.requirePath();
    const now = new Date().toISOString();
    const data = { ...input, paidAt: paidAtFor(input.status, input.paidAt), updatedAt: now };
    if (id) {
      await this.gateway.updateDoc(`${path}/transactions/${id}`, data);
      return id;
    }
    return this.gateway.addDoc(`${path}/transactions`, { ...data, createdAt: now });
  }

  /** Pago / pendente with one tap: the paid day is today. */
  async setStatus(transaction: Transaction, status: TransactionStatus): Promise<void> {
    const path = this.requirePath();
    await this.gateway.updateDoc(`${path}/transactions/${transaction.id}`, {
      status,
      paidAt: paidAtFor(status, null),
      updatedAt: new Date().toISOString(),
    });
  }

  async deleteTransaction(id: string): Promise<void> {
    await this.gateway.deleteDoc(`${this.requirePath()}/transactions/${id}`);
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
    const path = this.requirePath();
    const now = new Date().toISOString();
    if (!id) {
      return this.gateway.addDoc(`${path}/recurring`, {
        ...input,
        launchedMonths: [],
        createdAt: now,
        updatedAt: now,
      });
    }
    const current = currentMonthKey();
    const rule = (this.recurringRules() ?? []).find((r) => r.id === id);
    const followers = (this.transactions() ?? []).filter(
      (t) => t.recurringId === id && t.status === 'pendente' && t.month >= current,
    );
    await this.gateway.runBatch((batch) => {
      batch.update(`${path}/recurring/${id}`, { ...input, updatedAt: now });
      if (!rule) return;
      const updated: RecurringRule = { ...rule, ...input };
      for (const entry of followers) {
        const fresh = recurringEntry(updated, entry.month);
        if (!fresh) {
          batch.delete(`${path}/transactions/${entry.id}`);
          continue;
        }
        batch.update(`${path}/transactions/${entry.id}`, {
          description: fresh.description,
          amount: fresh.amount,
          dueDate: fresh.dueDate,
          categoryId: fresh.categoryId,
          paymentMethodId: fresh.paymentMethodId,
          installment: fresh.installment,
          kind: fresh.kind,
          updatedAt: now,
        });
      }
    });
    return id;
  }

  /** Stops a fixed entry; its pending entries from this month on go too, paid ones stay. */
  async deleteRecurringRule(id: string): Promise<void> {
    const path = this.requirePath();
    const current = currentMonthKey();
    const followers = (this.transactions() ?? []).filter(
      (t) => t.recurringId === id && t.status === 'pendente' && t.month >= current,
    );
    await this.gateway.runBatch((batch) => {
      batch.delete(`${path}/recurring/${id}`);
      for (const entry of followers) batch.delete(`${path}/transactions/${entry.id}`);
    });
  }

  /** Launches a fixed entry's months now (the "Lançar" button), even with auto-launch off. */
  async launchMonth(month: string): Promise<number> {
    const path = this.requirePath();
    const entries = pendingRecurringEntries(
      this.recurringRules() ?? [],
      this.transactions() ?? [],
      month,
      month,
    );
    if (entries.length > 0) await this.launch(path, entries);
    return entries.length;
  }

  // ---- Categories and payment methods ----

  async saveCategory(input: WithoutId<Category>, id?: string): Promise<void> {
    const path = this.requirePath();
    const data = { ...input, budget: input.budget ?? 0 };
    if (id) await this.gateway.updateDoc(`${path}/categories/${id}`, data);
    else await this.gateway.addDoc(`${path}/categories`, data);
  }

  async deleteCategory(id: string): Promise<void> {
    await this.gateway.deleteDoc(`${this.requirePath()}/categories/${id}`);
  }

  async savePaymentMethod(input: WithoutId<PaymentMethod>, id?: string): Promise<void> {
    const path = this.requirePath();
    if (id) await this.gateway.updateDoc(`${path}/paymentMethods/${id}`, { ...input });
    else await this.gateway.addDoc(`${path}/paymentMethods`, { ...input });
  }

  async deletePaymentMethod(id: string): Promise<void> {
    await this.gateway.deleteDoc(`${this.requirePath()}/paymentMethods/${id}`);
  }

  async updateSettings(changes: Partial<WalletSettings>): Promise<void> {
    const path = this.requirePath();
    await this.gateway.updateDoc(path, { settings: { ...this.settings(), ...changes } });
  }

  // ---- Internals ----

  private requirePath(): string {
    const path = this.walletPath();
    if (!path) throw new Error('Entre na sua conta para salvar.');
    return path;
  }

  private watch<T extends { id: string }>(
    collection: string,
    compare: (a: T, b: T) => number,
  ): Signal<T[] | null> {
    return toSignal(
      toObservable(this.walletPath).pipe(
        switchMap((path) =>
          path
            ? this.gateway.collectionSnapshot<WithoutId<T>>(`${path}/${collection}`).pipe(
                map((docs) => [...(docs as unknown as T[])].sort(compare)),
                catchError((error: unknown) => {
                  console.error(`Could not read ${collection}`, error);
                  return of([] as T[]);
                }),
              )
            : of(null),
        ),
      ),
      { initialValue: null },
    );
  }

  private async ensureWallet(path: string, uid: string): Promise<void> {
    const existing = await this.gateway.getDoc<WithoutId<Wallet>>(path);
    if (existing) return;
    const now = new Date().toISOString();
    const wallet: WithoutId<Wallet> = {
      name: 'Minha carteira',
      ownerId: uid,
      memberIds: [uid],
      settings: DEFAULT_WALLET_SETTINGS,
      createdAt: now,
    };
    await this.gateway.runBatch((batch) => {
      batch.set(path, wallet);
      for (const category of DEFAULT_CATEGORIES) {
        batch.set(`${path}/categories/${categorySlug(category.name)}`, category);
      }
      batch.set(`${path}/paymentMethods/pix`, {
        name: 'Pix',
        owner: '',
        type: 'pix',
        hue: 'teal',
      });
    });
  }

  private async launch(path: string, entries: readonly TransactionInput[]): Promise<void> {
    const now = new Date().toISOString();
    await this.gateway.runBatch((batch) => {
      const monthsByRule = new Map<string, string[]>();
      for (const entry of entries) {
        const id = this.gateway.newId(`${path}/transactions`);
        batch.set(`${path}/transactions/${id}`, { ...entry, createdAt: now, updatedAt: now });
        if (entry.recurringId) {
          monthsByRule.set(entry.recurringId, [
            ...(monthsByRule.get(entry.recurringId) ?? []),
            entry.month,
          ]);
        }
      }
      for (const [ruleId, months] of monthsByRule) {
        batch.update(`${path}/recurring/${ruleId}`, {
          launchedMonths: this.gateway.arrayUnion(...months),
        });
      }
    });
  }
}

function paidAtFor(status: TransactionStatus, current: string | null): string | null {
  if (status === 'pendente') return null;
  return current ?? toDayString(new Date());
}

/** By due day (no due day last), then by description. */
function compareTransactions(a: Transaction, b: Transaction): number {
  const dayA = a.dueDate ?? `${a.month}-99`;
  const dayB = b.dueDate ?? `${b.month}-99`;
  if (dayA !== dayB) return dayA < dayB ? -1 : 1;
  return a.description.localeCompare(b.description, 'pt-BR');
}
