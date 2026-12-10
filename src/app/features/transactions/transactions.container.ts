import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import type {
  PeriodKind,
  Transaction,
  TransactionColumn,
  TransactionGrouping,
  TransactionKind,
} from '../../core/models';
import { TRANSACTION_COLUMNS, hueColor } from '../../core/models';
import { DrawerService, FinanceService, PeriodService } from '../../core/services';
import {
  PERIOD_KIND_LABELS,
  currentMonthKey,
  formatDay,
  formatInstallment,
  formatMoney,
  formatMonthKey,
  isOverdue,
  summarize,
} from '../../core/utils';
import { TransactionItemComponent } from '../../shared/components/transaction-item/transaction-item.component';
import {
  EnrAmountComponent,
  EnrBadgeComponent,
  EnrButtonComponent,
  EnrCheckboxComponent,
  EnrDataTableComponent,
  EnrEmptyStateComponent,
  EnrFilterBarComponent,
  EnrIconButtonComponent,
  EnrPageLayoutComponent,
  EnrPeriodSwitcherComponent,
  EnrSelectFieldComponent,
  EnrSkeletonComponent,
  EnrSurfaceComponent,
  EnrTextFieldComponent,
  FeedbackService,
  type EnrDataColumn,
  type EnrFilterOption,
  type EnrSegmentedOption,
  type EnrSelectOption,
} from '../../shared/ui';
import {
  EMPTY_FILTERS,
  filterTransactions,
  groupTransactions,
  type TransactionChip,
  type TransactionFilters,
} from './transactions.filters';

const PERIOD_OPTIONS: readonly EnrSegmentedOption[] = (
  ['mes', 'trimestre', 'semestre', 'ano'] as const
).map((kind) => ({ value: kind, label: PERIOD_KIND_LABELS[kind] }));

const GROUPING_OPTIONS: readonly EnrSelectOption[] = [
  { value: 'dueDate', label: 'Dia de vencimento' },
  { value: 'category', label: 'Categoria' },
  { value: 'paymentMethod', label: 'Forma de pagamento' },
  { value: 'status', label: 'Status' },
  { value: 'none', label: 'Sem agrupar' },
];

const CHIPS: readonly TransactionChip[] = [
  'despesa',
  'receita',
  'pendente',
  'vencido',
  'pago',
  'fixa',
  'variavel',
];

/**
 * Lançamentos: every entry of the period, filtered, grouped and with the columns the person
 * chose. Cards on a phone, a table on a large screen; one tap marks paid, another edits.
 */
@Component({
  selector: 'app-transactions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TransactionItemComponent,
    EnrAmountComponent,
    EnrBadgeComponent,
    EnrButtonComponent,
    EnrCheckboxComponent,
    EnrDataTableComponent,
    EnrEmptyStateComponent,
    EnrFilterBarComponent,
    EnrIconButtonComponent,
    EnrPageLayoutComponent,
    EnrPeriodSwitcherComponent,
    EnrSelectFieldComponent,
    EnrSkeletonComponent,
    EnrSurfaceComponent,
    EnrTextFieldComponent,
  ],
  templateUrl: './transactions.container.html',
  styleUrl: './transactions.container.scss',
})
export class TransactionsContainer {
  protected readonly finance = inject(FinanceService);
  protected readonly periods = inject(PeriodService);
  private readonly drawer = inject(DrawerService);
  private readonly feedback = inject(FeedbackService);

  /** `?categoria=`, `?tipo=`, `?status=` from the Painel's links. */
  readonly categoria = input<string>();
  readonly tipo = input<string>();
  readonly status = input<string>();

  protected readonly periodOptions = PERIOD_OPTIONS;
  protected readonly groupingOptions = GROUPING_OPTIONS;
  protected readonly columnChoices = TRANSACTION_COLUMNS;
  protected readonly ready = this.finance.ready;

  protected readonly filters = linkedSignal<TransactionFilters>(() => {
    const chips = [this.tipo(), this.status()].filter((c): c is TransactionChip =>
      CHIPS.includes(c as TransactionChip),
    );
    return {
      ...EMPTY_FILTERS,
      chips: chips.length ? chips : ['all'],
      categoryId: this.categoria() ?? '',
    };
  });
  protected readonly showColumns = signal(false);
  /** On a phone, category, payment and grouping wait behind "Mais filtros". */
  protected readonly moreFilters = signal(false);
  protected readonly hasExtraFilters = computed(() => {
    const f = this.filters();
    return !!(f.search || f.categoryId || f.paymentMethodId) || !f.chips.includes('all');
  });

  protected readonly settings = this.finance.settings;
  protected readonly visibleColumns = computed(() => this.settings().visibleColumns);

  private readonly inPeriod = computed(() => {
    const months = this.periods.months();
    return (this.finance.transactions() ?? []).filter((t) => months.includes(t.month));
  });

  protected readonly filtered = computed(() => filterTransactions(this.inPeriod(), this.filters()));

  protected readonly groups = computed(() =>
    groupTransactions(this.filtered(), this.settings().grouping, {
      category: (id) => this.categoryName(id),
      paymentMethod: (id) => this.finance.paymentMethodLabel(id),
    }),
  );

  protected readonly totals = computed(() => summarize(this.filtered(), this.periods.months()));

  protected readonly chipOptions = computed<EnrFilterOption[]>(() => {
    const list = this.inPeriod();
    const count = (predicate: (t: Transaction) => boolean) => list.filter(predicate).length;
    return [
      { id: 'all', label: 'Todos', testId: 'chip-all' },
      {
        id: 'despesa',
        label: 'Despesas',
        count: count((t) => t.kind === 'despesa'),
        testId: 'chip-despesa',
      },
      {
        id: 'receita',
        label: 'Receitas',
        count: count((t) => t.kind === 'receita'),
        testId: 'chip-receita',
      },
      {
        id: 'pendente',
        label: 'Pendentes',
        count: count((t) => t.status === 'pendente'),
        testId: 'chip-pendente',
      },
      {
        id: 'vencido',
        label: 'Vencidos',
        count: count((t) => isOverdue(t)),
        attention: true,
        testId: 'chip-vencido',
      },
      { id: 'pago', label: 'Pagos', testId: 'chip-pago' },
      { id: 'fixa', label: 'Fixas', testId: 'chip-fixa' },
      { id: 'variavel', label: 'Variáveis', testId: 'chip-variavel' },
    ];
  });

  protected readonly categoryOptions = computed<EnrSelectOption[]>(() => [
    { value: '', label: 'Todas as categorias' },
    { value: 'none', label: 'Sem categoria' },
    ...(this.finance.categories() ?? []).map((c) => ({
      value: c.id,
      label: `${c.name} (${c.kind === 'receita' ? 'receita' : 'despesa'})`,
    })),
  ]);

  protected readonly paymentOptions = computed<EnrSelectOption[]>(() => [
    { value: '', label: 'Todas as formas' },
    ...(this.finance.paymentMethods() ?? []).map((m) => ({
      value: m.id,
      label: this.finance.paymentMethodLabel(m.id),
    })),
  ]);

  // ---- Table (large screens) ----

  private readonly descriptionCell =
    viewChild.required<TemplateRef<{ $implicit: Transaction }>>('descriptionCell');
  private readonly amountCell =
    viewChild.required<TemplateRef<{ $implicit: Transaction }>>('amountCell');
  private readonly statusCell =
    viewChild.required<TemplateRef<{ $implicit: Transaction }>>('statusCell');
  private readonly categoryCell =
    viewChild.required<TemplateRef<{ $implicit: Transaction }>>('categoryCell');

  protected readonly tableColumns = computed<EnrDataColumn<Transaction>[]>(() => {
    const chosen = this.visibleColumns();
    const all: Record<TransactionColumn, EnrDataColumn<Transaction>> = {
      status: {
        id: 'status',
        label: 'Status',
        value: (t) => this.statusLabel(t),
        cell: this.statusCell(),
      },
      kind: {
        id: 'kind',
        label: 'Tipo',
        value: (t) => (t.kind === 'receita' ? 'Receita' : 'Despesa'),
      },
      category: {
        id: 'category',
        label: 'Categoria',
        value: (t) => this.categoryName(t.categoryId),
        cell: this.categoryCell(),
      },
      nature: {
        id: 'nature',
        label: 'Fixa/variável',
        value: (t) => (t.nature === 'fixa' ? 'Fixa' : 'Variável'),
      },
      month: { id: 'month', label: 'Mês', value: (t) => formatMonthKey(t.month, true) },
      dueDate: { id: 'dueDate', label: 'Vencimento', value: (t) => formatDay(t.dueDate, true) },
      paymentMethod: {
        id: 'paymentMethod',
        label: 'Forma de pagamento',
        value: (t) => this.finance.paymentMethodLabel(t.paymentMethodId),
      },
      installment: {
        id: 'installment',
        label: 'Parcela',
        value: (t) => formatInstallment(t.installment),
      },
      notes: { id: 'notes', label: 'Observações', value: (t) => t.notes },
    };
    const leading = chosen.includes('status') ? [all.status] : [];
    return [
      ...leading,
      {
        id: 'description',
        label: 'Descrição',
        value: (t) => t.description,
        cell: this.descriptionCell(),
      },
      ...TRANSACTION_COLUMNS.filter((c) => c.id !== 'status' && chosen.includes(c.id)).map(
        (c) => all[c.id],
      ),
      {
        id: 'amount',
        label: 'Valor',
        value: (t) => formatMoney(t.amount),
        cell: this.amountCell(),
        align: 'end',
      },
    ];
  });

  // ---- Actions ----

  protected changeKind(kind: string): void {
    this.periods.setKind(kind as PeriodKind);
  }

  protected setChips(values: string[]): void {
    this.filters.update((f) => ({ ...f, chips: values as TransactionChip[] }));
  }

  protected setSearch(search: string): void {
    this.filters.update((f) => ({ ...f, search }));
  }

  protected setCategory(categoryId: string): void {
    this.filters.update((f) => ({ ...f, categoryId }));
  }

  protected setPaymentMethod(paymentMethodId: string): void {
    this.filters.update((f) => ({ ...f, paymentMethodId }));
  }

  protected clearFilters(): void {
    this.filters.set(EMPTY_FILTERS);
  }

  protected async setGrouping(grouping: string): Promise<void> {
    await this.saveSettings({ grouping: grouping as TransactionGrouping });
  }

  protected async toggleColumn(column: TransactionColumn, on: boolean): Promise<void> {
    const current = this.visibleColumns();
    const next = on
      ? TRANSACTION_COLUMNS.map((c) => c.id).filter((id) => id === column || current.includes(id))
      : current.filter((id) => id !== column);
    await this.saveSettings({ visibleColumns: next });
  }

  protected newTransaction(kind: TransactionKind): void {
    const months = this.periods.months();
    const current = currentMonthKey();
    this.drawer.open({
      kind: 'transaction',
      data: { transaction: null, kind, month: months.includes(current) ? current : months[0] },
    });
  }

  protected open(transaction: Transaction): void {
    this.drawer.open({ kind: 'transaction', data: { transaction } });
  }

  protected async setStatus(transaction: Transaction, status: 'pago' | 'pendente'): Promise<void> {
    try {
      await this.finance.setStatus(transaction, status);
      this.feedback.success(
        status === 'pago'
          ? `${transaction.description}: ${transaction.kind === 'receita' ? 'recebida' : 'paga'}`
          : `${transaction.description}: pendente de novo`,
      );
    } catch {
      this.feedback.error('Não deu para salvar. Tente de novo.');
    }
  }

  protected toggle(transaction: Transaction): void {
    void this.setStatus(transaction, transaction.status === 'pago' ? 'pendente' : 'pago');
  }

  protected categoryName(id: string | null): string {
    return (id && this.finance.categoryById().get(id)?.name) || '';
  }

  protected categoryHue(id: string | null) {
    return (id && this.finance.categoryById().get(id)?.hue) || null;
  }

  protected hue(id: string | null): string {
    return hueColor(this.categoryHue(id));
  }

  protected statusLabel(t: Transaction): string {
    if (t.status === 'pago') return t.kind === 'receita' ? 'Recebido' : 'Pago';
    return isOverdue(t) ? 'Vencido' : 'Pendente';
  }

  protected statusVariant(t: Transaction): 'success' | 'danger' | 'warning' {
    if (t.status === 'pago') return 'success';
    return isOverdue(t) ? 'danger' : 'warning';
  }

  protected installment(t: Transaction): string {
    return formatInstallment(t.installment);
  }

  private async saveSettings(
    changes: Parameters<FinanceService['updateSettings']>[0],
  ): Promise<void> {
    try {
      await this.finance.updateSettings(changes);
    } catch {
      this.feedback.error('Não deu para guardar a preferência.');
    }
  }
}
