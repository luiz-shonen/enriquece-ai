import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import type { Transaction, TransactionKind } from '../../core/models';
import { hueColor } from '../../core/models';
import { AuthService, DrawerService, FinanceService, PeriodService } from '../../core/services';
import {
  addMonths,
  buildInsights,
  formatMoney,
  formatMonthKey,
  debtProgress,
  formatPercent,
  totalOwed,
  summarize,
} from '../../core/utils';
import { PeriodBarComponent } from '../../shared/components/period-bar/period-bar.component';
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
  EnrProgressComponent,
  EnrSectionComponent,
  EnrSkeletonComponent,
  EnrSurfaceComponent,
  FeedbackService,
  type EnrBarListItem,
  type EnrMonthChartPoint,
} from '../../shared/ui';

/** How many tips show before "Ver todas". */
const INSIGHTS_SHOWN = 3;

/** Painel: the period at a glance — balance, what is left to pay, where the money went, tips. */
@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PeriodBarComponent,
    TransactionItemComponent,
    EnrAmountComponent,
    EnrBarListComponent,
    EnrButtonComponent,
    EnrEmptyStateComponent,
    EnrIconComponent,
    EnrInsightCardComponent,
    EnrMonthChartComponent,
    EnrPageLayoutComponent,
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
  /** Despesas of the period by who pays and how ("Luiz · Nubank"): the card bills to come. */
  protected readonly methodBars = computed<EnrBarListItem[]>(() => {
    const months = this.periods.months();
    const totals = new Map<string | null, { total: number; pending: number }>();
    for (const t of this.transactions()) {
      if (t.kind !== 'despesa' || !months.includes(t.month)) continue;
      const entry = totals.get(t.paymentMethodId) ?? { total: 0, pending: 0 };
      entry.total += t.amount;
      if (t.status === 'pendente') entry.pending += t.amount;
      totals.set(t.paymentMethodId, entry);
    }
    return [...totals.entries()]
      .sort((a, b) => b[1].total - a[1].total)
      .map(([id, { total, pending }]) => ({
        id: id ?? 'none',
        label: this.finance.paymentMethodLabel(id) || 'Sem forma de pagamento',
        color: hueColor(id ? this.finance.paymentMethodById().get(id)?.hue : null),
        value: total,
        valueLabel: formatMoney(total),
        caption: pending > 0 ? `Falta pagar ${formatMoney(pending)}` : 'Tudo pago',
      }));
  });

  /** What is still owed across active debts, for the card that links to Dívidas. */
  protected readonly debtsOwed = computed(() =>
    totalOwed(
      (this.finance.debts() ?? [])
        .filter((d) => d.status === 'ativa')
        .map((d) => debtProgress(d, this.transactions(), this.finance.recurringRules() ?? [])),
    ),
  );
  protected readonly activeDebts = computed(
    () => (this.finance.debts() ?? []).filter((d) => d.status === 'ativa').length,
  );

  protected openMethod(item: EnrBarListItem): void {
    void this.router.navigate(['/lancamentos'], { queryParams: { forma: item.id } });
  }

  protected openDebts(): void {
    void this.router.navigate(['/dividas']);
  }

  protected readonly chartTitle = computed(() =>
    this.periods.months().length === 1 ? 'Últimos 6 meses' : 'Mês a mês',
  );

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
