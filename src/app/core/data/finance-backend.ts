import type { Observable } from 'rxjs';
import type {
  Category,
  Debt,
  PaymentMethod,
  RecurringRule,
  Transaction,
  Wallet,
  WalletInvite,
  WalletMember,
  WalletSettings,
} from '../models/finance.model';

/** The rows of each table, in the app's shape (camelCase, cents, "YYYY-MM"). */
export interface FinanceTables {
  categories: Category;
  payment_methods: PaymentMethod;
  recurring_rules: RecurringRule;
  transactions: Transaction;
  debts: Debt;
}

export type FinanceTable = keyof FinanceTables;

export type NewRow<T> = Omit<T, 'id' | 'createdAt' | 'updatedAt'> & { id?: string };

/**
 * Where the household's money lives: Supabase for an account, the browser for the demo.
 * `FinanceService` is the only consumer; pages never see a backend.
 */
export abstract class FinanceBackend {
  /** The wallet of whoever signed in, created with the default categories when new. */
  abstract ensureWallet(): Promise<string>;

  abstract watchWallet(walletId: string): Observable<Wallet | null>;
  abstract watch<K extends FinanceTable>(
    table: K,
    walletId: string,
  ): Observable<FinanceTables[K][]>;
  abstract insert<K extends FinanceTable>(
    table: K,
    walletId: string,
    rows: readonly NewRow<FinanceTables[K]>[],
  ): Promise<string[]>;
  /**
   * Inserts entries launched by fixed rules; one that already exists for its rule and month
   * (another phone launched it first) is skipped, never duplicated.
   */
  abstract insertLaunched(walletId: string, rows: readonly NewRow<Transaction>[]): Promise<number>;
  abstract update<K extends FinanceTable>(
    table: K,
    id: string,
    patch: Partial<FinanceTables[K]>,
  ): Promise<void>;
  abstract remove(table: FinanceTable, id: string): Promise<void>;
  abstract updateWallet(
    walletId: string,
    patch: { name?: string; settings?: WalletSettings },
  ): Promise<void>;

  // ---- People of the household
  abstract watchMembers(walletId: string): Observable<WalletMember[]>;
  abstract watchInvites(walletId: string): Observable<WalletInvite[]>;
  /** Invites to other wallets waiting for my e-mail. */
  abstract watchMyInvites(email: string): Observable<WalletInvite[]>;
  abstract invite(walletId: string, email: string, byName: string): Promise<void>;
  abstract cancelInvite(walletId: string, email: string): Promise<void>;
  abstract removeMember(walletId: string, userId: string): Promise<void>;
  abstract acceptInvite(walletId: string): Promise<string>;
}
