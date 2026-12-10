import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import type { DebtDrawerData, DebtInput } from '../../../../core/models';
import { FinanceService } from '../../../../core/services';
import {
  currentMonthKey,
  debtProgress,
  formatMoney,
  formatMonthKey,
  maskMoneyInput,
  moneyInputValue,
  parseMoney,
  priceInstallment,
} from '../../../../core/utils';
import {
  ShortName,
  TransactionDescription,
  fieldError,
  normalizePlainText,
  requiredText,
  valueObjectValidator,
} from '../../../../core/value-objects';
import {
  EnrAmountComponent,
  EnrButtonComponent,
  EnrDialogService,
  EnrDrawerPanelComponent,
  EnrIconButtonComponent,
  EnrProgressComponent,
  EnrSelectFieldComponent,
  EnrTextFieldComponent,
  EnrTextareaFieldComponent,
  EnrToggleComponent,
  FeedbackService,
  revealFirstInvalidSoon,
  type EnrSelectOption,
} from '../../../../shared/ui';

const DAY_OPTIONS: EnrSelectOption[] = Array.from({ length: 31 }, (_, i) => ({
  value: String(i + 1),
  label: `Dia ${i + 1}`,
}));

function positiveInt(value: string, min: number, max: number): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

/** "4,99" → 4.99; empty → null. */
function parseRate(text: string): number | null {
  const cleaned = text.replace(/[^\d,.]/g, '').replace(',', '.');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 && n < 100 ? n : null;
}

/**
 * A debt: who is owed, how much, and how it is paid — in installments (each one launched every
 * month by itself and counted as paid down) or freely, with extra payments ("amortização").
 */
@Component({
  selector: 'app-debt-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    EnrAmountComponent,
    EnrButtonComponent,
    EnrDrawerPanelComponent,
    EnrIconButtonComponent,
    EnrProgressComponent,
    EnrSelectFieldComponent,
    EnrTextFieldComponent,
    EnrTextareaFieldComponent,
    EnrToggleComponent,
  ],
  templateUrl: './debt-drawer.component.html',
  styleUrl: './debt-drawer.component.scss',
})
export class DebtDrawerComponent implements OnInit {
  readonly data = input.required<DebtDrawerData>();
  readonly closed = output<void>();

  private readonly finance = inject(FinanceService);
  private readonly feedback = inject(FeedbackService);
  private readonly dialog = inject(EnrDialogService);
  private readonly fb = inject(FormBuilder);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly dayOptions = DAY_OPTIONS;
  protected readonly fieldError = fieldError;
  protected readonly maskMoney = maskMoneyInput;
  protected readonly hasPlan = signal(true);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    creditor: ['', [requiredText, valueObjectValidator(ShortName.validate)]],
    description: ['', [valueObjectValidator(TransactionDescription.validate)]],
    total: [''],
    rate: [''],
    installments: ['12'],
    nextInstallment: ['1'],
    installmentAmount: [''],
    dueDay: ['10'],
    categoryId: [''],
    paymentMethodId: [''],
    notes: [''],
  });
  protected readonly extraPayment = this.fb.nonNullable.control('');

  private readonly values = toSignal(this.form.valueChanges, { initialValue: this.form.value });

  protected readonly isEdit = computed(() => this.data().debt !== null);
  /** The plan of an existing debt is edited in Fixas, not here (its history stays intact). */
  protected readonly hasExistingPlan = computed(() => {
    const debt = this.data().debt;
    return !!debt && (this.finance.recurringRules() ?? []).some((r) => r.debtId === debt.id);
  });

  protected readonly progress = computed(() => {
    const debt = this.data().debt;
    if (!debt) return null;
    const live = (this.finance.debts() ?? []).find((d) => d.id === debt.id) ?? debt;
    return debtProgress(
      live,
      this.finance.transactions() ?? [],
      this.finance.recurringRules() ?? [],
    );
  });

  /** With a plan, what is still owed: the installments left × their amount. */
  protected readonly planTotal = computed(() => {
    const v = this.values();
    const amount = parseMoney(v.installmentAmount ?? '') ?? 0;
    const total = positiveInt(v.installments ?? '', 1, 600) ?? 0;
    const next = positiveInt(v.nextInstallment ?? '', 1, 600) ?? 1;
    return Math.max(0, total - next + 1) * amount;
  });

  /** "Com 2,5% a.m., 12 parcelas de R$ 945,60": a hint to fill the installment amount. */
  protected readonly suggestion = computed(() => {
    const v = this.values();
    const total = parseMoney(v.total ?? '');
    const n = positiveInt(v.installments ?? '', 1, 600);
    if (!total || !n || !this.hasPlan() || this.isEdit()) return null;
    const amount = priceInstallment(total, n, parseRate(v.rate ?? ''));
    return { amount, label: `${n}× de ${formatMoney(amount)}` };
  });

  protected readonly categoryOptions = computed<EnrSelectOption[]>(() => [
    { value: '', label: 'Sem categoria' },
    ...(this.finance.categories() ?? [])
      .filter((c) => c.kind === 'despesa')
      .map((c) => ({ value: c.id, label: c.name })),
  ]);

  protected readonly paymentOptions = computed<EnrSelectOption[]>(() => [
    { value: '', label: 'Não informar' },
    ...(this.finance.paymentMethods() ?? []).map((m) => ({
      value: m.id,
      label: this.finance.paymentMethodLabel(m.id),
    })),
  ]);

  ngOnInit(): void {
    const debt = this.data().debt;
    if (!debt) {
      const loans = (this.finance.categories() ?? []).find((c) =>
        c.name.toLowerCase().startsWith('dívida'),
      );
      if (loans) this.form.controls.categoryId.setValue(loans.id);
      return;
    }
    this.hasPlan.set(false);
    this.form.patchValue({
      creditor: debt.creditor,
      description: debt.description,
      total: moneyInputValue(debt.totalAmount),
      rate: debt.interestRate === null ? '' : String(debt.interestRate).replace('.', ','),
      categoryId: debt.categoryId ?? '',
      paymentMethodId: debt.paymentMethodId ?? '',
      notes: debt.notes,
    });
  }

  protected useSuggestion(): void {
    const s = this.suggestion();
    if (s) this.form.controls.installmentAmount.setValue(moneyInputValue(s.amount));
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      revealFirstInvalidSoon(this.host.nativeElement);
      return;
    }
    const v = this.form.getRawValue();
    const planOn = this.hasPlan() && !this.isEdit();
    const installments = positiveInt(v.installments, 1, 600);
    const next = positiveInt(v.nextInstallment, 1, 600);
    const installmentAmount = parseMoney(v.installmentAmount);
    if (planOn && (!installments || !next || next > installments || !installmentAmount)) {
      this.feedback.error('Confira as parcelas: quantas, qual é a próxima e o valor de cada uma.');
      return;
    }
    const total = planOn ? this.planTotal() : parseMoney(v.total);
    if (!total) {
      this.feedback.error('Informe quanto você deve.');
      return;
    }
    const existing = this.data().debt;
    const input: DebtInput = {
      creditor: normalizePlainText(v.creditor),
      description: normalizePlainText(v.description),
      totalAmount: total,
      interestRate: parseRate(v.rate),
      startMonth: existing?.startMonth ?? currentMonthKey(),
      status: existing?.status ?? 'ativa',
      categoryId: v.categoryId || null,
      paymentMethodId: v.paymentMethodId || null,
      notes: normalizePlainText(v.notes, true),
    };
    this.saving.set(true);
    try {
      await this.finance.saveDebt(
        input,
        planOn && installments && next && installmentAmount
          ? { installments, nextInstallment: next, installmentAmount, dueDay: Number(v.dueDay) }
          : null,
        existing?.id,
      );
      this.feedback.success(
        existing
          ? 'Dívida atualizada'
          : planOn
            ? 'Dívida criada. As parcelas entram sozinhas todo mês.'
            : 'Dívida criada',
      );
      this.closed.emit();
    } catch (error: unknown) {
      console.error(error);
      this.feedback.error('Não deu para salvar. Tente de novo.');
    } finally {
      this.saving.set(false);
    }
  }

  protected async registerPayment(): Promise<void> {
    const debt = this.data().debt;
    const amount = parseMoney(this.extraPayment.value);
    if (!debt || !amount) {
      this.feedback.error('Informe o valor pago.');
      return;
    }
    try {
      await this.finance.payDebt(debt, amount);
      this.extraPayment.setValue('');
      this.feedback.success(`Pagamento de ${formatMoney(amount)} registrado`);
    } catch {
      this.feedback.error('Não deu para registrar. Tente de novo.');
    }
  }

  protected async settle(): Promise<void> {
    const debt = this.data().debt;
    if (!debt) return;
    const ok = await firstValueFrom(
      this.dialog.confirm({
        title: 'Marcar como quitada?',
        message: `"${debt.creditor}" sai das dívidas ativas e as parcelas pendentes deixam de ser lançadas.`,
        confirmLabel: 'Quitar',
        cancelLabel: 'Voltar',
      }),
    );
    if (!ok) return;
    try {
      await this.finance.settleDebt(debt);
      this.feedback.success('Dívida quitada. Parabéns!');
      this.closed.emit();
    } catch {
      this.feedback.error('Não deu para salvar. Tente de novo.');
    }
  }

  protected async remove(): Promise<void> {
    const debt = this.data().debt;
    if (!debt) return;
    const ok = await firstValueFrom(
      this.dialog.confirm({
        title: 'Excluir esta dívida?',
        message: `"${debt.creditor}" e as parcelas ainda pendentes serão excluídas. Os pagamentos feitos ficam no histórico.`,
        confirmLabel: 'Excluir',
        cancelLabel: 'Manter',
        tone: 'danger',
      }),
    );
    if (!ok) return;
    try {
      await this.finance.deleteDebt(debt);
      this.feedback.success('Dívida excluída');
      this.closed.emit();
    } catch {
      this.feedback.error('Não deu para excluir. Tente de novo.');
    }
  }

  protected monthLabel(month: string | null): string {
    return month ? formatMonthKey(month) : '';
  }
}
