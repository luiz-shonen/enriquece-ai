import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import type { RecurringRule, TransactionKind } from '../../core/models';
import { hueColor } from '../../core/models';
import { DrawerService, FinanceService } from '../../core/services';
import {
  addMonths,
  currentMonthKey,
  formatMonthKey,
  formatPercent,
  recurringOccurrence,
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
  FeedbackService,
} from '../../shared/ui';

interface RuleView {
  readonly rule: RecurringRule;
  readonly categoryName: string;
  readonly categoryColor: string;
  readonly paymentLabel: string;
  /** "Parcela 8 de 18 · última em mai/27", "Até dez/26", or empty for every month. */
  readonly schedule: string;
  /** 0–100 for installments, null otherwise. */
  readonly progress: number | null;
  /** Launched in the current month (active and in range). */
  readonly thisMonth: boolean;
}

/** Fixas: what enters and leaves every month by itself, and how much of the income it takes. */
@Component({
  selector: 'app-recurring',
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
  templateUrl: './recurring.container.html',
  styleUrl: './recurring.container.scss',
})
export class RecurringContainer {
  private readonly finance = inject(FinanceService);
  private readonly drawer = inject(DrawerService);
  private readonly feedback = inject(FeedbackService);

  protected readonly ready = computed(() => this.finance.recurringRules() !== null);
  protected readonly currentMonth = currentMonthKey();
  protected readonly currentMonthLabel = formatMonthKey(this.currentMonth);
  protected readonly autoLaunch = computed(() => this.finance.settings().autoLaunchRecurring);

  private readonly views = computed<RuleView[]>(() =>
    (this.finance.recurringRules() ?? []).map((rule) => this.toView(rule)),
  );
  protected readonly expenses = computed(() =>
    this.views().filter((v) => v.rule.kind === 'despesa'),
  );
  protected readonly incomes = computed(() =>
    this.views().filter((v) => v.rule.kind === 'receita'),
  );

  /** The month's fixed totals: only what is active and launched this month. */
  protected readonly monthlyExpense = computed(() =>
    this.expenses()
      .filter((v) => v.thisMonth)
      .reduce((sum, v) => sum + v.rule.amount, 0),
  );
  protected readonly monthlyIncome = computed(() =>
    this.incomes()
      .filter((v) => v.thisMonth)
      .reduce((sum, v) => sum + v.rule.amount, 0),
  );
  protected readonly share = computed(() =>
    this.monthlyIncome() > 0 ? this.monthlyExpense() / this.monthlyIncome() : null,
  );
  protected readonly shareLabel = computed(() => {
    const share = this.share();
    return share === null ? '' : formatPercent(share);
  });
  protected readonly shareValue = computed(() =>
    Math.min(100, Math.round((this.share() ?? 0) * 100)),
  );

  protected create(kind: TransactionKind): void {
    this.drawer.open({ kind: 'recurring', data: { rule: null, kind } });
  }

  protected edit(rule: RecurringRule): void {
    this.drawer.open({ kind: 'recurring', data: { rule } });
  }

  protected async launchNow(): Promise<void> {
    try {
      const count = await this.finance.launchMonth(this.currentMonth);
      this.feedback.success(
        count === 0
          ? `As fixas de ${this.currentMonthLabel} já estão lançadas`
          : `${count} ${count === 1 ? 'fixa lançada' : 'fixas lançadas'} em ${this.currentMonthLabel}`,
      );
    } catch {
      this.feedback.error('Não deu para lançar. Tente de novo.');
    }
  }

  private toView(rule: RecurringRule): RuleView {
    const category = rule.categoryId ? this.finance.categoryById().get(rule.categoryId) : undefined;
    const occurrence = recurringOccurrence(rule, this.currentMonth);
    let schedule = '';
    let progress: number | null = null;
    if (rule.installments !== null) {
      const last = addMonths(rule.startMonth, rule.installments - 1);
      const number = occurrence?.installment;
      schedule = number
        ? `Parcela ${number} de ${rule.installments} · última em ${formatMonthKey(last, true)}`
        : `${rule.installments} parcelas · ${formatMonthKey(rule.startMonth, true)} a ${formatMonthKey(last, true)}`;
      progress = number ? Math.round((number / rule.installments) * 100) : null;
    } else if (rule.endMonth) {
      schedule = `Até ${formatMonthKey(rule.endMonth, true)}`;
    }
    return {
      rule,
      categoryName: category?.name ?? '',
      categoryColor: hueColor(category?.hue),
      paymentLabel: this.finance.paymentMethodLabel(rule.paymentMethodId),
      schedule,
      progress,
      thisMonth: occurrence !== null,
    };
  }
}
