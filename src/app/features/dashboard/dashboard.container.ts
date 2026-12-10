import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import type { PeriodKind, Transaction, TransactionKind } from '../../core/models';
import { hueColor } from '../../core/models';
import { AuthService, DrawerService, FinanceService, PeriodService } from '../../core/services';
import {
  PERIOD_KIND_LABELS,
  addMonths,
  buildInsights,
  formatMoney,
  formatMonthKey,
  formatPercent,
  summarize,
} from '../../core/utils';
import { TransactionItemComponent } from '../../shared/components/transaction-item/transaction-item.component';
import {
  EnrAmountComponent,
  EnrBarListComponent,
  EnrButtonComponent,
  EnrEmptyStateComponent,
  EnrIconComponent,
  EnrInsightCardComponent,
  EnrMonthChartComponent,
  EnrPageLayoutComponent,
  EnrPeriodSwitcherComponent,
  EnrProgressComponent,
  EnrSectionComponent,
  EnrSkeletonComponent,
  EnrSurfaceComponent,
  FeedbackService,
  type EnrBarListItem,
  type EnrMonthChartPoint,
  type EnrSegmentedOption,
} from '../../shared/ui';

const PERIOD_OPTIONS: readonly EnrSegmentedOption[] = (
  ['mes', 'trimestre', 'semestre', 'ano'] as const
).map((kind) => ({ value: kind, label: PERIOD_KIND_LABELS[kind], testId: `period-${kind}` }));

/** How many tips show before "Ver todas". */
const INSIGHTS_SHOWN = 3;

/** Painel: the period at a glance — balance, what is left to pay, where the money went, tips. */
@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TransactionItemComponent,
    EnrAmountComponent,
    EnrBarListComponent,
    EnrButtonComponent,
    EnrEmptyStateComponent,
    EnrIconComponent,
    EnrInsightCardComponent,
    EnrMonthChartComponent,
    EnrPageLayoutComponent,
    EnrPeriodSwitcherComponent,
    EnrProgressComponent,
    EnrSectionComponent,
    EnrSkeletonComponent,
    EnrSurfaceComponent,
  ],
  templateUrl: './dashboard.container.html',
  styleUrl: './dashboard.container.scss',
})
export class DashboardContainer {
  protected readonly finance = inject(FinanceService);
  protected readonly periods = inject(PeriodService);
  private readonly auth = inject(AuthService);
  private readonly drawer = inject(DrawerService);
  private readonly router = inject(Router);
  private readonly feedback = inject(FeedbackService);

  protected readonly periodOptions = PERIOD_OPTIONS;
  protected readonly firstName = computed(() => this.auth.displayName().split(' ')[0] ?? '');
  protected readonly ready = this.finance.ready;
  private readonly transactions = computed(() => this.finance.transactions() ?? []);
  protected readonly isEmpty = computed(() => this.ready() && this.transactions().length === 0);

  protected readonly summary = computed(() =>
    summarize(this.transactions(), this.periods.months()),
  );

  protected readonly balanceText = computed(() => signedMoney(this.summary().balance));
  protected readonly realizedText = computed(() => signedMoney(this.summary().realizedBalance));

  protected readonly paidShare = computed(() => {
    const s = this.summary();
    return s.expense > 0 ? Math.round((s.expensePaid / s.expense) * 100) : 0;
  });

  protected readonly insights = computed(() =>
    buildInsights({
      transactions: this.transactions(),
      months: this.periods.months(),
      categories: this.finance.categories() ?? [],
    }),
  );
  protected readonly insightsExpanded = signal(false);
  protected readonly visibleInsights = computed(() =>
    this.insightsExpanded() ? this.insights() : this.insights().slice(0, INSIGHTS_SHOWN),
  );
  protected readonly hiddenInsights = computed(() =>
    Math.max(0, this.insights().length - INSIGHTS_SHOWN),
  );

  /** The bills still to pay in the period, the overdue and the closest first. */
  protected readonly upcoming = computed(() =>
    this.transactions()
      .filter(
        (t) =>
          t.kind === 'despesa' &&
          t.status === 'pendente' &&
          this.periods.months().includes(t.month),
      )
      .sort((a, b) => ((a.dueDate ?? '9999') < (b.dueDate ?? '9999') ? -1 : 1))
      .slice(0, 6),
  );
  protected readonly upcomingCount = computed(
    () =>
      this.transactions().filter(
        (t) =>
          t.kind === 'despesa' &&
          t.status === 'pendente' &&
          this.periods.months().includes(t.month),
      ).length,
  );

  protected readonly categoryBars = computed<EnrBarListItem[]>(() => {
    const categories = this.finance.categoryById();
    const months = this.periods.months().length;
    return this.summary().expenseByCategory.map((total) => {
      const category = total.categoryId ? categories.get(total.categoryId) : undefined;
      return {
        id: total.categoryId ?? 'none',
        label: category?.name ?? 'Sem categoria',
        color: hueColor(category?.hue),
        value: total.total,
        valueLabel: formatMoney(total.total),
        caption: `${formatPercent(total.share)} das despesas · ${total.count} ${total.count === 1 ? 'lançamento' : 'lançamentos'}${
          category?.budget ? ` · limite ${formatMoney(category.budget * months)}` : ''
        }`,
        limit: category?.budget ? category.budget * months : undefined,
      };
    });
  });

  /** For one month, the six months up to it; for longer periods, each of its months. */
  protected readonly chartPoints = computed<EnrMonthChartPoint[]>(() => {
    const months = this.periods.months();
    const range =
      months.length === 1
        ? Array.from({ length: 6 }, (_, i) => addMonths(months[0], i - 5))
        : months;
    return summarize(this.transactions(), range).byMonth.map((m) => ({
      label: formatMonthKey(m.month, true),
      income: m.income,
      expense: m.expense,
      description: `Receitas ${formatMoney(m.income)} · Despesas ${formatMoney(m.expense)}`,
    }));
  });
  protected readonly chartTitle = computed(() =>
    this.periods.months().length === 1 ? 'Últimos 6 meses' : 'Mês a mês',
  );

  protected changeKind(kind: string): void {
    this.periods.setKind(kind as PeriodKind);
  }

  protected newTransaction(kind: TransactionKind): void {
    this.drawer.open({
      kind: 'transaction',
      data: { transaction: null, kind, month: this.defaultMonth() },
    });
  }

  protected open(transaction: Transaction): void {
    this.drawer.open({ kind: 'transaction', data: { transaction } });
  }

  protected async setStatus(transaction: Transaction, status: 'pago' | 'pendente'): Promise<void> {
    try {
      await this.finance.setStatus(transaction, status);
      this.feedback.success(
        status === 'pago' ? `${transaction.description} marcada como paga` : 'Voltou para pendente',
      );
    } catch {
      this.feedback.error('Não deu para salvar. Tente de novo.');
    }
  }

  protected openCategory(item: EnrBarListItem): void {
    void this.router.navigate(['/lancamentos'], {
      queryParams: { categoria: item.id, tipo: 'despesa' },
    });
  }

  protected seeAllPending(): void {
    void this.router.navigate(['/lancamentos'], {
      queryParams: { status: 'pendente', tipo: 'despesa' },
    });
  }

  protected categoryName(id: string | null): string {
    return (id && this.finance.categoryById().get(id)?.name) || '';
  }

  protected categoryHue(id: string | null) {
    return (id && this.finance.categoryById().get(id)?.hue) || null;
  }

  /** New entries go to the period's current month when it holds today, else its first. */
  private defaultMonth(): string {
    const months = this.periods.months();
    const today = new Date();
    const current = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    return months.includes(current) ? current : months[0];
  }
}

function signedMoney(cents: number): string {
  return `${cents < 0 ? '− ' : ''}${formatMoney(Math.abs(cents))}`;
}
