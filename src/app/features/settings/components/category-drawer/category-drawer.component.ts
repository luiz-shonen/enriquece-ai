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
import { CATEGORY_HUE_OPTIONS } from '../../../../core/models';
import type { CategoryDrawerData, CategoryHue, TransactionKind } from '../../../../core/models';
import { FinanceService } from '../../../../core/services';
import { maskMoneyInput, moneyInputValue, parseMoney } from '../../../../core/utils';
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
  EnrSegmentedControlComponent,
  EnrTextFieldComponent,
  EnrSwatchPickerComponent,
  FeedbackService,
  revealFirstInvalidSoon,
} from '../../../../shared/ui';

const KIND_OPTIONS = [
  { value: 'despesa', label: 'Despesa' },
  { value: 'receita', label: 'Receita' },
] as const;

/** A category: its name, colour and, for despesas, an optional monthly limit. */
@Component({
  selector: 'app-category-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    EnrButtonComponent,
    EnrDrawerPanelComponent,
    EnrSegmentedControlComponent,
    EnrTextFieldComponent,
    EnrSwatchPickerComponent,
  ],
  templateUrl: './category-drawer.component.html',
  styleUrl: './category-drawer.component.scss',
})
export class CategoryDrawerComponent implements OnInit {
  readonly data = input.required<CategoryDrawerData>();
  readonly closed = output<void>();

  private readonly finance = inject(FinanceService);
  private readonly feedback = inject(FeedbackService);
  private readonly dialog = inject(EnrDialogService);
  private readonly fb = inject(FormBuilder);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly kindOptions = KIND_OPTIONS;
  protected readonly fieldError = fieldError;
  protected readonly hueOptions = CATEGORY_HUE_OPTIONS;
  protected readonly maskMoney = maskMoneyInput;
  protected readonly kind = signal<TransactionKind>('despesa');
  protected readonly hue = signal<CategoryHue>('teal');
  protected readonly saving = signal(false);
  protected readonly isEdit = computed(() => this.data().category !== null);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [requiredText, valueObjectValidator(ShortName.validate)]],
    budget: [''],
  });

  /** How many entries use it: deleting leaves them "Sem categoria". */
  protected readonly usage = computed(() => {
    const id = this.data().category?.id;
    return id ? (this.finance.transactions() ?? []).filter((t) => t.categoryId === id).length : 0;
  });

  ngOnInit(): void {
    const { category, kind } = this.data();
    if (!category) {
      this.kind.set(kind ?? 'despesa');
      return;
    }
    this.kind.set(category.kind);
    this.hue.set(category.hue);
    this.form.setValue({
      name: category.name,
      budget: category.budget ? moneyInputValue(category.budget) : '',
    });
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
      await this.finance.saveCategory(
        {
          name: normalizePlainText(value.name),
          kind: this.kind(),
          hue: this.hue(),
          budget: this.kind() === 'despesa' ? (parseMoney(value.budget) ?? 0) : 0,
        },
        this.data().category?.id,
      );
      this.feedback.success(this.isEdit() ? 'Categoria atualizada' : 'Categoria criada');
      this.closed.emit();
    } catch {
      this.feedback.error('Não deu para salvar. Tente de novo.');
    } finally {
      this.saving.set(false);
    }
  }

  protected async remove(): Promise<void> {
    const category = this.data().category;
    if (!category) return;
    const used = this.usage();
    const confirmed = await firstValueFrom(
      this.dialog.confirm({
        title: `Excluir "${category.name}"?`,
        message: used
          ? `${used} ${used === 1 ? 'lançamento fica' : 'lançamentos ficam'} sem categoria.`
          : 'Nenhum lançamento usa esta categoria.',
        confirmLabel: 'Excluir',
        cancelLabel: 'Manter',
        tone: 'danger',
      }),
    );
    if (!confirmed) return;
    try {
      await this.finance.deleteCategory(category.id);
      this.feedback.success('Categoria excluída');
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
