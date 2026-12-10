import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import type { Debt, DebtProgress } from '../../core/models';
import { DrawerService, FinanceService } from '../../core/services';
import {
  currentMonthKey,
  debtProgress,
  formatMonthKey,
  formatPercent,
  totalOwed,
} from '../../core/utils';
import {
  EnrAmountComponent,
  EnrBadgeComponent,
  EnrButtonComponent,
  EnrEmptyStateComponent,
  EnrIconComponent,
  EnrListRowComponent,
  EnrPageLayoutComponent,
  EnrProgressComponent,
  EnrSectionComponent,
  EnrSkeletonComponent,
  EnrSurfaceComponent,
} from '../../shared/ui';

/**
 * Dívidas: what the household owes, how much is left of each, when it ends, and how much of
 * this month goes to them. Installments come from fixed rules; extra payments from the drawer.
 */
@Component({
  selector: 'app-debts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    EnrAmountComponent,
    EnrBadgeComponent,
    EnrButtonComponent,
    EnrEmptyStateComponent,
    EnrIconComponent,
    EnrListRowComponent,
    EnrPageLayoutComponent,
    EnrProgressComponent,
    EnrSectionComponent,
    EnrSkeletonComponent,
    EnrSurfaceComponent,
  ],
  templateUrl: './debts.container.html',
  styleUrl: './debts.container.scss',
})
export class DebtsContainer {
  private readonly finance = inject(FinanceService);
  private readonly drawer = inject(DrawerService);

  protected readonly ready = computed(() => this.finance.debts() !== null);
  protected readonly showSettled = signal(false);

  private readonly progress = computed<DebtProgress[]>(() =>
    (this.finance.debts() ?? []).map((debt) =>
      debtProgress(debt, this.finance.transactions() ?? [], this.finance.recurringRules() ?? []),
    ),
  );
  protected readonly active = computed(() =>
    this.progress()
      .filter((p) => p.debt.status === 'ativa')
      .sort((a, b) => b.remaining - a.remaining),
  );
  protected readonly settled = computed(() =>
    this.progress().filter((p) => p.debt.status === 'quitada'),
  );
  protected readonly owed = computed(() => totalOwed(this.active()));

  /** What the debts take this month: their entries in the current month. */
  protected readonly thisMonth = computed(() => {
    const month = currentMonthKey();
    const ids = new Set(this.active().map((p) => p.debt.id));
    return (this.finance.transactions() ?? [])
      .filter((t) => t.month === month && t.debtId && ids.has(t.debtId))
      .reduce((sum, t) => sum + t.amount, 0);
  });

  /** The share of this month's receitas that goes to debts. */
  protected readonly incomeShare = computed(() => {
    const month = currentMonthKey();
    const income = (this.finance.transactions() ?? [])
      .filter((t) => t.month === month && t.kind === 'receita')
      .reduce((sum, t) => sum + t.amount, 0);
    return income > 0 ? this.thisMonth() / income : null;
  });
  protected readonly shareLabel = computed(() => {
    const share = this.incomeShare();
    return share === null ? '' : formatPercent(share);
  });

  /** When the last installment of all plans falls ("livre das parcelas em set/27"). */
  protected readonly freeFrom = computed(() => {
    const months = this.active()
      .map((p) => p.lastMonth)
      .filter((m): m is string => !!m)
      .sort();
    return months.length ? formatMonthKey(months[months.length - 1], true) : '';
  });

  protected create(): void {
    this.drawer.open({ kind: 'debt', data: { debt: null } });
  }

  protected open(debt: Debt): void {
    this.drawer.open({ kind: 'debt', data: { debt } });
  }

  protected rateLabel(rate: number): string {
    return `${rate.toLocaleString('pt-BR', { maximumFractionDigits: 3 })}%`;
  }

  protected planLabel(p: DebtProgress): string {
    if (p.totalInstallments === null) return 'Sem parcelas fixas';
    const last = p.lastMonth ? formatMonthKey(p.lastMonth, true) : '';
    return `${p.paidInstallments} parcelas pagas · última em ${last}`;
  }
}
