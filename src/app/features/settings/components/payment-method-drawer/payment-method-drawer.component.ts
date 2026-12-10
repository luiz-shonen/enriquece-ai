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
import {
  CATEGORY_HUE_OPTIONS,
  PAYMENT_METHOD_TYPE_LABELS,
  type CategoryHue,
  type PaymentMethodDrawerData,
  type PaymentMethodType,
} from '../../../../core/models';
import { FinanceService } from '../../../../core/services';
import {
  ShortName,
  fieldError,
  normalizePlainText,
  requiredText,
  valueObjectValidator,
} from '../../../../core/value-objects';
import {
  EnrButtonComponent,
  EnrDialogService,
  EnrDrawerPanelComponent,
  EnrSelectFieldComponent,
  EnrTextFieldComponent,
  EnrSwatchPickerComponent,
  FeedbackService,
  revealFirstInvalidSoon,
  type EnrSelectOption,
} from '../../../../shared/ui';

const TYPE_OPTIONS: EnrSelectOption[] = Object.entries(PAYMENT_METHOD_TYPE_LABELS).map(
  ([value, label]) => ({ value, label }),
);

/** How a bill is paid and by whom: "Luiz · Nubank (crédito)", "Jéssica · Pix". */
@Component({
  selector: 'app-payment-method-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    EnrButtonComponent,
    EnrDrawerPanelComponent,
    EnrSelectFieldComponent,
    EnrTextFieldComponent,
    EnrSwatchPickerComponent,
  ],
  templateUrl: './payment-method-drawer.component.html',
  styleUrl: './payment-method-drawer.component.scss',
})
export class PaymentMethodDrawerComponent implements OnInit {
  readonly data = input.required<PaymentMethodDrawerData>();
  readonly closed = output<void>();

  private readonly finance = inject(FinanceService);
  private readonly feedback = inject(FeedbackService);
  private readonly dialog = inject(EnrDialogService);
  private readonly fb = inject(FormBuilder);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly typeOptions = TYPE_OPTIONS;
  protected readonly fieldError = fieldError;
  protected readonly hueOptions = CATEGORY_HUE_OPTIONS;
  protected readonly hue = signal<CategoryHue>('blue');
  protected readonly saving = signal(false);
  protected readonly isEdit = computed(() => this.data().method !== null);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [requiredText, valueObjectValidator(ShortName.validate)]],
    owner: ['', [valueObjectValidator(ShortName.validate)]],
    type: ['credito' as PaymentMethodType],
  });

  ngOnInit(): void {
    const method = this.data().method;
    if (!method) return;
    this.hue.set(method.hue);
    this.form.setValue({ name: method.name, owner: method.owner, type: method.type });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      revealFirstInvalidSoon(this.host.nativeElement);
      return;
    }
    const value = this.form.getRawValue();
    this.saving.set(true);
    try {
      await this.finance.savePaymentMethod(
        {
          name: normalizePlainText(value.name),
          owner: normalizePlainText(value.owner),
          type: value.type,
          hue: this.hue(),
        },
        this.data().method?.id,
      );
      this.feedback.success(
        this.isEdit() ? 'Forma de pagamento atualizada' : 'Forma de pagamento criada',
      );
      this.closed.emit();
    } catch {
      this.feedback.error('Não deu para salvar. Tente de novo.');
    } finally {
      this.saving.set(false);
    }
  }

  protected async remove(): Promise<void> {
    const method = this.data().method;
    if (!method) return;
    const confirmed = await firstValueFrom(
      this.dialog.confirm({
        title: 'Excluir esta forma de pagamento?',
        message: 'Os lançamentos que a usam ficam sem forma de pagamento.',
        confirmLabel: 'Excluir',
        cancelLabel: 'Manter',
        tone: 'danger',
      }),
    );
    if (!confirmed) return;
    try {
      await this.finance.deletePaymentMethod(method.id);
      this.feedback.success('Forma de pagamento excluída');
      this.closed.emit();
    } catch {
      this.feedback.error('Não deu para excluir. Tente de novo.');
    }
  }

  protected setHue(value: string): void {
    const hue = CATEGORY_HUE_OPTIONS.find((o) => o.value === value)?.value;
    if (hue) this.hue.set(hue);
  }
}
