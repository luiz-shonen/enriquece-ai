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
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import type {
  CostNature,
  Installment,
  TransactionDrawerData,
  TransactionInput,
  TransactionKind,
} from '../../../../core/models';
import { FinanceService } from '../../../../core/services';
import {
  addMonths,
  currentMonthKey,
  formatMonthKey,
  maskMoneyInput,
  moneyInputValue,
  parseDay,
  parseMoney,
  splitInstallmentFromDescription,
  toDayString,
} from '../../../../core/utils';
import {
  EntryNotes,
  TransactionDescription,
  fieldError,
  normalizePlainText,
  requiredText,
  valueObjectValidator,
} from '../../../../core/value-objects';
import {
  EnrButtonComponent,
  EnrDateFieldComponent,
  EnrDialogService,
  EnrDrawerPanelComponent,
  EnrIconButtonComponent,
  EnrSegmentedControlComponent,
  EnrSelectFieldComponent,
  EnrTextFieldComponent,
  EnrTextareaFieldComponent,
  EnrToggleComponent,
  FeedbackService,
  revealFirstInvalidSoon,
  type EnrSelectOption,
} from '../../../../shared/ui';

const KIND_OPTIONS = [
  { value: 'despesa', label: 'Despesa', icon: 'south_west', testId: 'kind-despesa' },
  { value: 'receita', label: 'Receita', icon: 'north_east', testId: 'kind-receita' },
] as const;

const NATURE_OPTIONS = [
  { value: 'variavel', label: 'Variável', testId: 'nature-variavel' },
  { value: 'fixa', label: 'Fixa', testId: 'nature-fixa' },
] as const;

function amountValidator(control: { value: unknown }) {
  const cents = parseMoney(typeof control.value === 'string' ? control.value : '');
  return cents && cents > 0 ? null : { amount: true };
}

/** Creates or edits one entry: what it is, how much, when, and how it was paid. */
@Component({
  selector: 'app-transaction-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    EnrButtonComponent,
    EnrDateFieldComponent,
    EnrDrawerPanelComponent,
    EnrIconButtonComponent,
    EnrSegmentedControlComponent,
    EnrSelectFieldComponent,
    EnrTextFieldComponent,
    EnrTextareaFieldComponent,
    EnrToggleComponent,
  ],
  templateUrl: './transaction-drawer.component.html',
  styleUrl: './transaction-drawer.component.scss',
})
export class TransactionDrawerComponent implements OnInit {
  readonly data = input.required<TransactionDrawerData>();
  readonly closed = output<void>();

  private readonly finance = inject(FinanceService);
  private readonly feedback = inject(FeedbackService);
  private readonly dialog = inject(EnrDialogService);
  private readonly fb = inject(FormBuilder);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly kindOptions = KIND_OPTIONS;
  protected readonly natureOptions = NATURE_OPTIONS;
  protected readonly fieldError = fieldError;
  protected readonly maskMoney = maskMoneyInput;

  protected readonly kind = signal<TransactionKind>('despesa');
  protected readonly nature = signal<CostNature>('variavel');
  protected readonly paid = signal(false);
  protected readonly installmentOn = signal(false);
  /** A new fixa entry can also become a fixed rule, launched every month from now on. */
  protected readonly repeatMonthly = signal(true);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    description: ['', [requiredText, valueObjectValidator(TransactionDescription.validate)]],
    amount: ['', [amountValidator]],
    month: [currentMonthKey(), Validators.required],
    dueDate: this.fb.control<Date | null>(null),
    categoryId: [''],
    paymentMethodId: [''],
    installmentCurrent: ['1'],
    installmentTotal: ['12'],
    notes: ['', [valueObjectValidator((v) => EntryNotes.validate(v))]],
  });

  private readonly descriptionValue = toSignal(this.form.controls.description.valueChanges, {
    initialValue: '',
  });

  protected readonly isEdit = computed(() => this.data().transaction !== null);
  protected readonly heading = computed(() => {
    if (this.isEdit()) return this.data().transaction?.description ?? 'Lançamento';
    return this.kind() === 'receita' ? 'Nova receita' : 'Nova despesa';
  });

  protected readonly categoryOptions = computed<EnrSelectOption[]>(() => [
    { value: '', label: 'Sem categoria' },
    ...(this.finance.categories() ?? [])
      .filter((c) => c.kind === this.kind())
      .map((c) => ({ value: c.id, label: c.name })),
  ]);

  protected readonly paymentOptions = computed<EnrSelectOption[]>(() => [
    { value: '', label: 'Não informar' },
    ...(this.finance.paymentMethods() ?? []).map((m) => ({
      value: m.id,
      label: this.finance.paymentMethodLabel(m.id),
    })),
  ]);

  protected readonly monthOptions = computed<EnrSelectOption[]>(() => {
    const anchor = this.data().transaction?.month ?? this.data().month ?? currentMonthKey();
    return Array.from({ length: 25 }, (_, i) => addMonths(anchor, i - 12)).map((m) => ({
      value: m,
      label: formatMonthKey(m),
    }));
  });

  /** "Parcela carro 08/18" typed in the description: offer to fill the installment. */
  protected readonly typedInstallment = computed(
    () => splitInstallmentFromDescription(this.descriptionValue()).installment,
  );

  ngOnInit(): void {
    const { transaction, kind, month } = this.data();
    if (!transaction) {
      this.kind.set(kind ?? 'despesa');
      if (month) this.form.controls.month.setValue(month);
      return;
    }
    this.kind.set(transaction.kind);
    this.nature.set(transaction.nature);
    this.paid.set(transaction.status === 'pago');
    this.installmentOn.set(transaction.installment !== null);
    this.repeatMonthly.set(false);
    this.form.setValue({
      description: transaction.description,
      amount: moneyInputValue(transaction.amount),
      month: transaction.month,
      dueDate: parseDay(transaction.dueDate),
      categoryId: transaction.categoryId ?? '',
      paymentMethodId: transaction.paymentMethodId ?? '',
      installmentCurrent: String(transaction.installment?.current ?? 1),
      installmentTotal: String(transaction.installment?.total ?? 12),
      notes: transaction.notes,
    });
  }

  protected setKind(value: string): void {
    this.kind.set(value as TransactionKind);
    const category = this.form.controls.categoryId.value;
    if (category && !this.categoryOptions().some((o) => o.value === category)) {
      this.form.controls.categoryId.setValue('');
    }
  }

  protected setNature(value: string): void {
    this.nature.set(value as CostNature);
  }

  protected useTypedInstallment(): void {
    const parsed = splitInstallmentFromDescription(this.form.controls.description.value);
    if (!parsed.installment) return;
    this.form.controls.description.setValue(parsed.description);
    this.form.controls.installmentCurrent.setValue(String(parsed.installment.current));
    this.form.controls.installmentTotal.setValue(String(parsed.installment.total));
    this.installmentOn.set(true);
  }

  protected amountError(): string {
    const control = this.form.controls.amount;
    return control.touched && control.invalid ? 'Informe um valor maior que zero' : '';
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      revealFirstInvalidSoon(this.host.nativeElement);
      return;
    }
    const value = this.form.getRawValue();
    const installment = this.readInstallment();
    if (this.installmentOn() && !installment) {
      this.feedback.error('A parcela atual precisa estar entre 1 e o total.');
      return;
    }
    const input: TransactionInput = {
      kind: this.kind(),
      description: normalizePlainText(value.description),
      amount: parseMoney(value.amount) ?? 0,
      status: this.paid() ? 'pago' : 'pendente',
      month: value.month,
      dueDate: value.dueDate ? toDayString(value.dueDate) : null,
      paidAt: this.paid() ? (this.data().transaction?.paidAt ?? null) : null,
      nature: this.nature(),
      categoryId: value.categoryId || null,
      paymentMethodId: value.paymentMethodId || null,
      recurringId: this.data().transaction?.recurringId ?? null,
      debtId: this.data().transaction?.debtId ?? null,
      installment,
      notes: normalizePlainText(value.notes, true),
    };

    this.saving.set(true);
    try {
      const existing = this.data().transaction;
      if (!existing && this.offerRepeat() && this.repeatMonthly()) {
        const ruleId = await this.finance.saveRecurringRule({
          kind: input.kind,
          description: input.description,
          amount: input.amount,
          dueDay: input.dueDate ? Number(input.dueDate.slice(8, 10)) : 10,
          startMonth: installment
            ? addMonths(input.month, -(installment.current - 1))
            : input.month,
          endMonth: null,
          installments: installment?.total ?? null,
          categoryId: input.categoryId,
          paymentMethodId: input.paymentMethodId,
          debtId: null,
          active: true,
          notes: '',
        });
        await this.finance.saveTransaction({ ...input, recurringId: ruleId });
        this.feedback.success('Salvo. Ela será lançada sozinha nos próximos meses.');
      } else {
        await this.finance.saveTransaction(input, existing?.id);
        this.feedback.success(existing ? 'Lançamento atualizado' : 'Lançamento criado');
      }
      this.closed.emit();
    } catch (error: unknown) {
      console.error(error);
      this.feedback.error('Não deu para salvar. Tente de novo.');
    } finally {
      this.saving.set(false);
    }
  }

  protected async duplicate(): Promise<void> {
    const transaction = this.data().transaction;
    if (!transaction) return;
    try {
      await this.finance.duplicateToNextMonth(transaction);
      this.feedback.success(`Copiado para ${formatMonthKey(addMonths(transaction.month, 1))}`);
      this.closed.emit();
    } catch {
      this.feedback.error('Não deu para copiar. Tente de novo.');
    }
  }

  protected async remove(): Promise<void> {
    const transaction = this.data().transaction;
    if (!transaction) return;
    const confirmed = await firstValueFrom(
      this.dialog.confirm({
        title: 'Excluir lançamento?',
        message: transaction.recurringId
          ? `"${transaction.description}" sai deste mês. A despesa fixa continua nos próximos; para parar de vez, exclua-a em Fixas.`
          : `"${transaction.description}" será excluído. Não dá para desfazer.`,
        confirmLabel: 'Excluir',
        cancelLabel: 'Manter',
        tone: 'danger',
      }),
    );
    if (!confirmed) return;
    try {
      await this.finance.deleteTransaction(transaction.id);
      this.feedback.success('Lançamento excluído');
      this.closed.emit();
    } catch {
      this.feedback.error('Não deu para excluir. Tente de novo.');
    }
  }

  /** Repeating is offered for a new fixa entry only. */
  protected offerRepeat(): boolean {
    return !this.isEdit() && this.nature() === 'fixa';
  }

  private readInstallment(): Installment | null {
    if (!this.installmentOn()) return null;
    const current = Number(this.form.controls.installmentCurrent.value);
    const total = Number(this.form.controls.installmentTotal.value);
    if (!Number.isInteger(current) || !Number.isInteger(total)) return null;
    if (current < 1 || total < 2 || current > total || total > 360) return null;
    return { current, total };
  }
}
