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
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import type {
  RecurringDrawerData,
  RecurringRuleInput,
  TransactionKind,
} from '../../../../core/models';
import { FinanceService } from '../../../../core/services';
import {
  addMonths,
  currentMonthKey,
  formatMonthKey,
  maskMoneyInput,
  moneyInputValue,
  parseMoney,
} from '../../../../core/utils';
import {
  TransactionDescription,
  fieldError,
  normalizePlainText,
  requiredText,
  valueObjectValidator,
} from '../../../../core/value-objects';
import {
  EnrButtonComponent,
  EnrDialogService,
  EnrDrawerPanelComponent,
  EnrSegmentedControlComponent,
  EnrSelectFieldComponent,
  EnrTextFieldComponent,
  EnrToggleComponent,
  FeedbackService,
  revealFirstInvalidSoon,
  type EnrSelectOption,
} from '../../../../shared/ui';

const KIND_OPTIONS = [
  { value: 'despesa', label: 'Despesa', icon: 'south_west' },
  { value: 'receita', label: 'Receita', icon: 'north_east' },
] as const;

const DAY_OPTIONS: EnrSelectOption[] = Array.from({ length: 31 }, (_, i) => ({
  value: String(i + 1),
  label: `Dia ${i + 1}`,
}));

function amountValidator(control: { value: unknown }) {
  const cents = parseMoney(typeof control.value === 'string' ? control.value : '');
  return cents && cents > 0 ? null : { amount: true };
}

/**
 * A fixed entry ("Água todo dia 7", "Parcela carro em 18x"): launched into every month by
 * itself. Changing it updates the pending entries already launched from this month on.
 */
@Component({
  selector: 'app-recurring-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    EnrButtonComponent,
    EnrDrawerPanelComponent,
    EnrSegmentedControlComponent,
    EnrSelectFieldComponent,
    EnrTextFieldComponent,
    EnrToggleComponent,
  ],
  templateUrl: './recurring-drawer.component.html',
  styleUrl: './recurring-drawer.component.scss',
})
export class RecurringDrawerComponent implements OnInit {
  readonly data = input.required<RecurringDrawerData>();
  readonly closed = output<void>();

  private readonly finance = inject(FinanceService);
  private readonly feedback = inject(FeedbackService);
  private readonly dialog = inject(EnrDialogService);
  private readonly fb = inject(FormBuilder);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly kindOptions = KIND_OPTIONS;
  protected readonly dayOptions = DAY_OPTIONS;
  protected readonly fieldError = fieldError;
  protected readonly maskMoney = maskMoneyInput;

  protected readonly kind = signal<TransactionKind>('despesa');
  protected readonly active = signal(true);
  protected readonly hasInstallments = signal(false);
  protected readonly hasEnd = signal(false);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    description: ['', [requiredText, valueObjectValidator(TransactionDescription.validate)]],
    amount: ['', [amountValidator]],
    dueDay: ['10'],
    startMonth: [currentMonthKey()],
    endMonth: [addMonths(currentMonthKey(), 11)],
    installments: ['12'],
    categoryId: [''],
    paymentMethodId: [''],
  });

  protected readonly isEdit = computed(() => this.data().rule !== null);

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
    const anchor = this.data().rule?.startMonth ?? currentMonthKey();
    return Array.from({ length: 49 }, (_, i) => addMonths(anchor, i - 24)).map((m) => ({
      value: m,
      label: formatMonthKey(m),
    }));
  });

  ngOnInit(): void {
    const { rule, kind } = this.data();
    if (!rule) {
      this.kind.set(kind ?? 'despesa');
      return;
    }
    this.kind.set(rule.kind);
    this.active.set(rule.active);
    this.hasInstallments.set(rule.installments !== null);
    this.hasEnd.set(rule.endMonth !== null);
    this.form.setValue({
      description: rule.description,
      amount: moneyInputValue(rule.amount),
      dueDay: String(rule.dueDay),
      startMonth: rule.startMonth,
      endMonth: rule.endMonth ?? addMonths(rule.startMonth, 11),
      installments: String(rule.installments ?? 12),
      categoryId: rule.categoryId ?? '',
      paymentMethodId: rule.paymentMethodId ?? '',
    });
  }

  protected setKind(value: string): void {
    this.kind.set(value as TransactionKind);
    this.form.controls.categoryId.setValue('');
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
    const installments = Number(value.installments);
    if (this.hasInstallments() && (!Number.isInteger(installments) || installments < 2)) {
      this.feedback.error('Informe em quantas parcelas (2 ou mais).');
      return;
    }
    if (this.hasEnd() && !this.hasInstallments() && value.endMonth < value.startMonth) {
      this.feedback.error('O último mês precisa ser depois do primeiro.');
      return;
    }
    const input: RecurringRuleInput = {
      kind: this.kind(),
      description: normalizePlainText(value.description),
      amount: parseMoney(value.amount) ?? 0,
      dueDay: Number(value.dueDay),
      startMonth: value.startMonth,
      endMonth: this.hasEnd() && !this.hasInstallments() ? value.endMonth : null,
      installments: this.hasInstallments() ? installments : null,
      categoryId: value.categoryId || null,
      paymentMethodId: value.paymentMethodId || null,
      debtId: this.data().rule?.debtId ?? null,
      active: this.active(),
      notes: this.data().rule?.notes ?? '',
    };
    this.saving.set(true);
    try {
      await this.finance.saveRecurringRule(input, this.data().rule?.id);
      this.feedback.success(
        this.isEdit()
          ? 'Fixa atualizada. As pendentes deste mês em diante também.'
          : 'Fixa criada. Ela será lançada sozinha todo mês.',
      );
      this.closed.emit();
    } catch (error: unknown) {
      console.error(error);
      this.feedback.error('Não deu para salvar. Tente de novo.');
    } finally {
      this.saving.set(false);
    }
  }

  protected async remove(): Promise<void> {
    const rule = this.data().rule;
    if (!rule) return;
    const confirmed = await firstValueFrom(
      this.dialog.confirm({
        title: 'Excluir esta fixa?',
        message: `"${rule.description}" deixa de ser lançada. As pendentes deste mês em diante saem; as já pagas ficam no histórico.`,
        confirmLabel: 'Excluir',
        cancelLabel: 'Manter',
        tone: 'danger',
      }),
    );
    if (!confirmed) return;
    try {
      await this.finance.deleteRecurringRule(rule.id);
      this.feedback.success('Fixa excluída');
      this.closed.emit();
    } catch {
      this.feedback.error('Não deu para excluir. Tente de novo.');
    }
  }
}
