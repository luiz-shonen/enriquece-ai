import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import type {
  Category,
  PaymentMethod,
  ThemeMode,
  TransactionColumn,
  TransactionGrouping,
  TransactionKind,
} from '../../core/models';
import { PAYMENT_METHOD_TYPE_LABELS, TRANSACTION_COLUMNS, hueColor } from '../../core/models';
import { AuthService, DrawerService, FinanceService, ThemeService } from '../../core/services';
import { formatMoney } from '../../core/utils';
import {
  EnrAvatarComponent,
  EnrButtonComponent,
  EnrCheckboxComponent,
  EnrIconComponent,
  EnrListRowComponent,
  EnrPageLayoutComponent,
  EnrSectionComponent,
  EnrSegmentedControlComponent,
  EnrSelectFieldComponent,
  EnrSurfaceComponent,
  EnrToggleComponent,
  FeedbackService,
  type EnrSelectOption,
} from '../../shared/ui';

const THEME_OPTIONS = [
  { value: 'light', label: 'Claro', icon: 'light_mode' },
  { value: 'dark', label: 'Escuro', icon: 'dark_mode' },
  { value: 'system', label: 'Sistema', icon: 'brightness_auto' },
] as const;

const GROUPING_OPTIONS: readonly EnrSelectOption[] = [
  { value: 'dueDate', label: 'Dia de vencimento' },
  { value: 'category', label: 'Categoria' },
  { value: 'paymentMethod', label: 'Forma de pagamento' },
  { value: 'status', label: 'Status' },
  { value: 'none', label: 'Sem agrupar' },
];

/** Ajustes: the account, the look, how entries show, the categories and payment methods. */
@Component({
  selector: 'app-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    EnrAvatarComponent,
    EnrButtonComponent,
    EnrCheckboxComponent,
    EnrIconComponent,
    EnrListRowComponent,
    EnrPageLayoutComponent,
    EnrSectionComponent,
    EnrSegmentedControlComponent,
    EnrSelectFieldComponent,
    EnrSurfaceComponent,
    EnrToggleComponent,
  ],
  templateUrl: './settings.container.html',
  styleUrl: './settings.container.scss',
})
export class SettingsContainer {
  private readonly auth = inject(AuthService);
  private readonly finance = inject(FinanceService);
  private readonly drawer = inject(DrawerService);
  private readonly router = inject(Router);
  private readonly feedback = inject(FeedbackService);
  protected readonly theme = inject(ThemeService);

  protected readonly themeOptions = THEME_OPTIONS;
  protected readonly groupingOptions = GROUPING_OPTIONS;
  protected readonly columnChoices = TRANSACTION_COLUMNS;
  protected readonly typeLabels = PAYMENT_METHOD_TYPE_LABELS;
  protected readonly hueColor = hueColor;

  protected readonly user = this.auth.currentUser;
  protected readonly displayName = this.auth.displayName;
  protected readonly isDemo = this.auth.isDemo;
  protected readonly isSuperAdmin = this.auth.isSuperAdmin;
  protected readonly settings = this.finance.settings;

  protected readonly expenseCategories = computed(() =>
    (this.finance.categories() ?? []).filter((c) => c.kind === 'despesa'),
  );
  protected readonly incomeCategories = computed(() =>
    (this.finance.categories() ?? []).filter((c) => c.kind === 'receita'),
  );
  protected readonly methods = computed(() => this.finance.paymentMethods() ?? []);

  protected budgetLabel(category: Category): string {
    return category.budget ? `Limite ${formatMoney(category.budget)}/mês` : '';
  }

  protected methodLabel(method: PaymentMethod): string {
    return this.finance.paymentMethodLabel(method.id);
  }

  protected setTheme(mode: string): void {
    this.theme.setMode(mode as ThemeMode);
  }

  protected newCategory(kind: TransactionKind): void {
    this.drawer.open({ kind: 'category', data: { category: null, kind } });
  }

  protected editCategory(category: Category): void {
    this.drawer.open({ kind: 'category', data: { category } });
  }

  protected newMethod(): void {
    this.drawer.open({ kind: 'paymentMethod', data: { method: null } });
  }

  protected editMethod(method: PaymentMethod): void {
    this.drawer.open({ kind: 'paymentMethod', data: { method } });
  }

  protected async toggleColumn(column: TransactionColumn, on: boolean): Promise<void> {
    const current = this.settings().visibleColumns;
    const next = on
      ? TRANSACTION_COLUMNS.map((c) => c.id).filter((id) => id === column || current.includes(id))
      : current.filter((id) => id !== column);
    await this.save({ visibleColumns: next });
  }

  protected async setGrouping(value: string | null): Promise<void> {
    await this.save({ grouping: (value ?? 'none') as TransactionGrouping });
  }

  protected async setAutoLaunch(on: boolean): Promise<void> {
    await this.save({ autoLaunchRecurring: on });
  }

  protected async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigate(['/login']);
  }

  protected openDesignSystem(): void {
    void this.router.navigate(['/design-system']);
  }

  private async save(changes: Parameters<FinanceService['updateSettings']>[0]): Promise<void> {
    try {
      await this.finance.updateSettings(changes);
    } catch {
      this.feedback.error('Não deu para guardar a preferência.');
    }
  }
}
