import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map, of } from 'rxjs';
import type {
  Transaction,
  Wallet,
  WalletInvite,
  WalletMember,
  WalletSettings,
} from '../models/finance.model';
import {
  FinanceBackend,
  type FinanceTable,
  type FinanceTables,
  type NewRow,
} from '../data/finance-backend';
import { DEMO_WALLET_ID, buildDemoStore, type DemoStore } from './demo-data';
import { DEMO_STORE_KEY, browserStorage } from './demo-mode';

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * The demo household, kept in memory and saved to localStorage after each change. Behaves like
 * the Supabase backend (same tables, same rules for launched entries), so the demo and the
 * E2E tests exercise the real screens.
 */
@Injectable({ providedIn: 'root' })
export class DemoBackend extends FinanceBackend {
  private readonly store$ = new BehaviorSubject<DemoStore>(this.load());

  async ensureWallet(): Promise<string> {
    return DEMO_WALLET_ID;
  }

  watchWallet(): Observable<Wallet | null> {
    return this.store$.pipe(map((store) => store.wallet));
  }

  watch<K extends FinanceTable>(table: K): Observable<FinanceTables[K][]> {
    return this.store$.pipe(map((store) => [...(store[table] as FinanceTables[K][])]));
  }

  async insert<K extends FinanceTable>(
    table: K,
    _walletId: string,
    rows: readonly NewRow<FinanceTables[K]>[],
  ): Promise<string[]> {
    const now = new Date().toISOString();
    const created = rows.map((row) => ({
      createdAt: now,
      updatedAt: now,
      ...row,
      id: row.id ?? newId(),
    }));
    this.change((store) => {
      (store[table] as unknown[]) = [...store[table], ...created];
    });
    return created.map((row) => row.id);
  }

  async insertLaunched(walletId: string, rows: readonly NewRow<Transaction>[]): Promise<number> {
    const existing = this.store$.value.transactions;
    const fresh = rows.filter(
      (row) => !existing.some((t) => t.recurringId === row.recurringId && t.month === row.month),
    );
    await this.insert('transactions', walletId, fresh);
    return fresh.length;
  }

  async update<K extends FinanceTable>(
    table: K,
    id: string,
    patch: Partial<FinanceTables[K]>,
  ): Promise<void> {
    this.change((store) => {
      (store[table] as unknown[]) = (store[table] as { id: string }[]).map((row) =>
        row.id === id ? { ...row, ...patch } : row,
      );
    });
  }

  async remove(table: FinanceTable, id: string): Promise<void> {
    this.change((store) => {
      (store[table] as unknown[]) = (store[table] as { id: string }[]).filter(
        (row) => row.id !== id,
      );
      // The database's "on delete set null / cascade", by hand.
      if (table === 'categories' || table === 'payment_methods') {
        const key = table === 'categories' ? 'categoryId' : 'paymentMethodId';
        for (const list of ['transactions', 'recurring_rules', 'debts'] as const) {
          (store[list] as unknown[]) = (store[list] as unknown as Record<string, unknown>[]).map(
            (row) => (row[key] === id ? { ...row, [key]: null } : row),
          );
        }
      }
      if (table === 'debts') {
        store.recurring_rules = store.recurring_rules.filter((r) => r.debtId !== id);
        store.transactions = store.transactions.map((t) =>
          t.debtId === id ? { ...t, debtId: null } : t,
        );
      }
      if (table === 'recurring_rules') {
        store.transactions = store.transactions.map((t) =>
          t.recurringId === id ? { ...t, recurringId: null } : t,
        );
      }
    });
  }

  async updateWallet(
    _: string,
    patch: { name?: string; settings?: WalletSettings },
  ): Promise<void> {
    this.change((store) => {
      store.wallet = { ...store.wallet, ...patch };
    });
  }

  watchMembers(): Observable<WalletMember[]> {
    return this.store$.pipe(map((store) => store.wallet_members));
  }

  watchInvites(): Observable<WalletInvite[]> {
    return of([]);
  }

  watchMyInvites(): Observable<WalletInvite[]> {
    return of([]);
  }

  async invite(): Promise<void> {
    throw new Error('Na demonstração não dá para convidar pessoas. Crie sua conta para isso.');
  }

  async cancelInvite(): Promise<void> {
    return;
  }

  async removeMember(): Promise<void> {
    return;
  }

  async acceptInvite(walletId: string): Promise<string> {
    return walletId;
  }

  private change(mutate: (store: DemoStore) => void): void {
    const next = structuredClone(this.store$.value);
    mutate(next);
    this.store$.next(next);
    try {
      browserStorage()?.setItem(DEMO_STORE_KEY, JSON.stringify(next));
    } catch {
      // Full or blocked storage: the demo keeps working, it just is not kept.
    }
  }

  private load(): DemoStore {
    try {
      const saved = browserStorage()?.getItem(DEMO_STORE_KEY);
      if (saved) return JSON.parse(saved) as DemoStore;
    } catch {
      // Broken saved data: start again from the sample.
    }
    return buildDemoStore();
  }
}
