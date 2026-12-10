import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { RealtimeChannel } from '@supabase/supabase-js';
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
} from './finance-backend';
import { numberOrNull, toCamel, toSnake } from './row-case';
import { SupabaseClientService } from './supabase.client';

type Row = Record<string, unknown>;

function fail(error: { message: string; code?: string } | null): void {
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
}

/** Per-table fixes after the generic snake → camel step. */
function fromDb<K extends FinanceTable>(table: K, row: Row): FinanceTables[K] {
  const camel = toCamel<Record<string, unknown>>(row);
  if (table === 'debts') {
    camel['interestRate'] = numberOrNull(camel['interestRate']);
    camel['totalAmount'] = Number(camel['totalAmount']);
  }
  if ('amount' in camel) camel['amount'] = Number(camel['amount']);
  if ('budget' in camel) camel['budget'] = Number(camel['budget']);
  return camel as unknown as FinanceTables[K];
}

let channelCount = 0;

/**
 * Supabase: Postgres tables guarded by row level security (members of the wallet only), read
 * once and then followed through Realtime. Any change to a table refetches it: the lists are
 * small (one household) and it keeps the order and joins in one place.
 */
@Injectable({ providedIn: 'root' })
export class SupabaseBackend extends FinanceBackend {
  private readonly supabase = inject(SupabaseClientService).client;

  async ensureWallet(): Promise<string> {
    const { data, error } = await this.supabase.rpc('ensure_wallet');
    fail(error);
    return data as string;
  }

  watchWallet(walletId: string): Observable<Wallet | null> {
    return this.follow('wallets', `id=eq.${walletId}`, async () => {
      const { data, error } = await this.supabase
        .from('wallets')
        .select('*')
        .eq('id', walletId)
        .maybeSingle();
      fail(error);
      return data ? toCamel<Wallet>(data as Row) : null;
    });
  }

  watch<K extends FinanceTable>(table: K, walletId: string): Observable<FinanceTables[K][]> {
    return this.follow(table, `wallet_id=eq.${walletId}`, async () => {
      const { data, error } = await this.supabase.from(table).select('*').eq('wallet_id', walletId);
      fail(error);
      return ((data ?? []) as Row[]).map((row) => fromDb(table, row));
    });
  }

  async insert<K extends FinanceTable>(
    table: K,
    walletId: string,
    rows: readonly NewRow<FinanceTables[K]>[],
  ): Promise<string[]> {
    if (rows.length === 0) return [];
    const { data, error } = await this.supabase
      .from(table)
      .insert(rows.map((row) => ({ ...toSnake(row as Row), wallet_id: walletId })))
      .select('id');
    fail(error);
    return ((data ?? []) as { id: string }[]).map((r) => r.id);
  }

  async insertLaunched(walletId: string, rows: readonly NewRow<Transaction>[]): Promise<number> {
    let inserted = 0;
    for (const row of rows) {
      const { error } = await this.supabase
        .from('transactions')
        .insert({ ...toSnake(row as Row), wallet_id: walletId });
      // 23505: this rule already has its entry for the month (launched elsewhere).
      if (error && error.code !== '23505') fail(error);
      if (!error) inserted++;
    }
    return inserted;
  }

  async update<K extends FinanceTable>(
    table: K,
    id: string,
    patch: Partial<FinanceTables[K]>,
  ): Promise<void> {
    const { error } = await this.supabase
      .from(table)
      .update(toSnake(patch as Row))
      .eq('id', id);
    fail(error);
  }

  async remove(table: FinanceTable, id: string): Promise<void> {
    const { error } = await this.supabase.from(table).delete().eq('id', id);
    fail(error);
  }

  async updateWallet(
    walletId: string,
    patch: { name?: string; settings?: WalletSettings },
  ): Promise<void> {
    const { error } = await this.supabase.from('wallets').update(patch).eq('id', walletId);
    fail(error);
  }

  watchMembers(walletId: string): Observable<WalletMember[]> {
    return this.follow('wallet_members', `wallet_id=eq.${walletId}`, async () => {
      const { data, error } = await this.supabase
        .from('wallet_members')
        .select('*')
        .eq('wallet_id', walletId)
        .order('joined_at');
      fail(error);
      return ((data ?? []) as Row[]).map((row) => toCamel<WalletMember>(row));
    });
  }

  watchInvites(walletId: string): Observable<WalletInvite[]> {
    return this.follow('wallet_invites', `wallet_id=eq.${walletId}`, async () => {
      const { data, error } = await this.supabase
        .from('wallet_invites')
        .select('*')
        .eq('wallet_id', walletId)
        .order('created_at');
      fail(error);
      return ((data ?? []) as Row[]).map((row) => toCamel<WalletInvite>(row));
    });
  }

  watchMyInvites(email: string): Observable<WalletInvite[]> {
    const mine = email.trim().toLowerCase();
    return this.follow('wallet_invites', `email=eq.${mine}`, async () => {
      const { data, error } = await this.supabase
        .from('wallet_invites')
        .select('*')
        .eq('email', mine);
      fail(error);
      return ((data ?? []) as Row[]).map((row) => toCamel<WalletInvite>(row));
    });
  }

  async invite(walletId: string, email: string, byName: string): Promise<void> {
    const { data } = await this.supabase.auth.getUser();
    const { error } = await this.supabase.from('wallet_invites').insert({
      wallet_id: walletId,
      email: email.trim().toLowerCase(),
      invited_by: data.user?.id ?? null,
      invited_by_name: byName,
    });
    fail(error);
  }

  async cancelInvite(walletId: string, email: string): Promise<void> {
    const { error } = await this.supabase
      .from('wallet_invites')
      .delete()
      .eq('wallet_id', walletId)
      .eq('email', email);
    fail(error);
  }

  async removeMember(walletId: string, userId: string): Promise<void> {
    const { error } = await this.supabase
      .from('wallet_members')
      .delete()
      .eq('wallet_id', walletId)
      .eq('user_id', userId);
    fail(error);
  }

  async acceptInvite(walletId: string): Promise<string> {
    const { data, error } = await this.supabase.rpc('accept_wallet_invite', { target: walletId });
    fail(error);
    return data as string;
  }

  /**
   * Loads with `load`, then loads again on every change Realtime reports for `table` rows
   * matching `filter`. Unsubscribing removes the channel.
   */
  private follow<T>(table: string, filter: string, load: () => Promise<T>): Observable<T> {
    return new Observable<T>((subscriber) => {
      let closed = false;
      let pending: ReturnType<typeof setTimeout> | null = null;
      const refresh = () => {
        load()
          .then((value) => {
            if (!closed) subscriber.next(value);
          })
          .catch((error: unknown) => {
            if (!closed) subscriber.error(error);
          });
      };
      const later = () => {
        if (pending) clearTimeout(pending);
        pending = setTimeout(refresh, 120);
      };
      refresh();
      const channel: RealtimeChannel = this.supabase
        .channel(`${table}-${filter}-${++channelCount}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table, filter }, later)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table, filter }, later)
        // Realtime cannot filter DELETE events (the old row carries only its key): any delete
        // in the table refetches, which RLS keeps to this household's rows.
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table }, later)
        .subscribe();
      return () => {
        closed = true;
        if (pending) clearTimeout(pending);
        void this.supabase.removeChannel(channel);
      };
    });
  }
}
