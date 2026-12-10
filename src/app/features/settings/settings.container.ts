import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Email } from '../../core/value-objects';
import { Router } from '@angular/router';
import type {
  Category,
  PaymentMethod,
  ThemeMode,
  TransactionColumn,
  TransactionGrouping,
  TransactionKind,
  WalletInvite,
} from '../../core/models';
import { PAYMENT_METHOD_TYPE_LABELS, TRANSACTION_COLUMNS, hueColor } from '../../core/models';
import { AuthService, DrawerService, FinanceService, ThemeService } from '../../core/services';
import { formatMoney, formatMonthKey, parseNotionCsv, type ImportResult } from '../../core/utils';
import {
  EnrAmountComponent,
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
  EnrIconButtonComponent,
  EnrTextFieldComponent,
  EnrDialogService,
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
    ReactiveFormsModule,
    EnrIconButtonComponent,
    EnrTextFieldComponent,
    EnrAmountComponent,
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
  private readonly dialog = inject(EnrDialogService);
  protected readonly members = this.finance.members;
  protected readonly invites = this.finance.invites;
  protected readonly myInvites = this.finance.myInvites;
  protected readonly isOwner = this.finance.isOwner;
  protected readonly inviteEmail = new FormControl('', { nonNullable: true });
  protected readonly inviteError = signal('');
  protected readonly inviting = signal(false);

  private readonly importResult = signal<ImportResult | null>(null);
  protected readonly importing = signal(false);
  protected readonly importPreview = computed(() => {
    const result = this.importResult();
    if (!result) return null;
    const months = result.rows.map((r) => r.entry.month).sort();
    const sum = (kind: 'despesa' | 'receita') =>
      result.rows.filter((r) => r.entry.kind === kind).reduce((t, r) => t + r.entry.amount, 0);
    return {
      rows: result.rows,
      problems: result.problems,
      range: months.length
        ? `${formatMonthKey(months[0], true)} a ${formatMonthKey(months[months.length - 1], true)}`
        : '',
      expense: sum('despesa'),
      income: sum('receita'),
    };
  });

  protected async readCsv(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      this.importResult.set(parseNotionCsv(await file.text()));
    } catch {
      this.feedback.error('Não deu para ler o arquivo. É um .csv do Notion?');
    }
  }

  protected async confirmImport(): Promise<void> {
    const result = this.importResult();
    if (!result || result.rows.length === 0) return;
    this.importing.set(true);
    try {
      const count = await this.finance.importEntries(result.rows);
      this.importResult.set(null);
      this.feedback.success(`${count} lançamentos importados`);
    } catch (error: unknown) {
      console.error(error);
      this.feedback.error('A importação parou no meio. Confira os lançamentos e tente de novo.');
    } finally {
      this.importing.set(false);
    }
  }

  protected async sendInvite(): Promise<void> {
    const email = this.inviteEmail.value.trim().toLowerCase();
    const problem = email ? Email.validate(email) : 'Digite o e-mail da pessoa';
    this.inviteError.set(problem ?? '');
    if (problem) return;
    if ((this.members() ?? []).some((m) => m.email === email)) {
      this.inviteError.set('Esta pessoa já está na carteira');
      return;
    }
    this.inviting.set(true);
    try {
      await this.finance.invite(email);
      this.inviteEmail.setValue('');
      this.feedback.success(`Convite enviado. ${email} entra ao fazer login com este e-mail.`);
    } catch (error: unknown) {
      this.feedback.error(
        error instanceof Error && error.message.includes('duplicate')
          ? 'Este e-mail já foi convidado.'
          : 'Não deu para convidar. Tente de novo.',
      );
    } finally {
      this.inviting.set(false);
    }
  }

  protected async cancelInvite(email: string): Promise<void> {
    try {
      await this.finance.cancelInvite(email);
    } catch {
      this.feedback.error('Não deu para cancelar. Tente de novo.');
    }
  }

  protected async removeMember(userId: string, name: string): Promise<void> {
    const ok = await firstValueFrom(
      this.dialog.confirm({
        title: `Tirar ${name} da carteira?`,
        message: 'A pessoa deixa de ver e editar o dinheiro da casa. Os lançamentos ficam.',
        confirmLabel: 'Tirar',
        cancelLabel: 'Manter',
        tone: 'danger',
      }),
    );
    if (!ok) return;
    try {
      await this.finance.removeMember(userId);
    } catch {
      this.feedback.error('Não deu para tirar. Tente de novo.');
    }
  }

  protected async acceptInvite(invite: WalletInvite): Promise<void> {
    try {
      await this.finance.acceptInvite(invite);
      this.feedback.success('Pronto! Agora você vê a carteira da casa.');
    } catch {
      this.feedback.error('Não deu para entrar na carteira. Tente de novo.');
    }
  }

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
