import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { CategoryHue, Transaction, TransactionColumn } from '../../../core/models';
import { hueColor } from '../../../core/models';
import {
  daysUntil,
  formatDay,
  formatInstallment,
  formatMonthKey,
  isOverdue,
} from '../../../core/utils';
import {
  EnrAmountComponent,
  EnrBadgeComponent,
  EnrIconButtonComponent,
  EnrListRowComponent,
} from '../../ui';

/**
 * One entry as a card row, made for a phone: a round check to mark it paid, what it is and its
 * details (the columns the person chose), and the amount with its sign. Tapping the row edits it.
 */
@Component({
  selector: 'app-transaction-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EnrAmountComponent, EnrBadgeComponent, EnrIconButtonComponent, EnrListRowComponent],
  host: {
    '[class.transaction-item--paid]': 'paid()',
    '[class.transaction-item--overdue]': 'overdue()',
  },
  templateUrl: './transaction-item.component.html',
  styleUrl: './transaction-item.component.scss',
})
export class TransactionItemComponent {
  readonly transaction = input.required<Transaction>();
  readonly categoryName = input('');
  readonly categoryHue = input<CategoryHue | null>(null);
  readonly paymentLabel = input('');
  /** Which details show under the description. */
  readonly columns = input<readonly TransactionColumn[]>(['category', 'dueDate']);
  readonly statusChange = output<'pago' | 'pendente'>();
  readonly opened = output<void>();

  protected readonly paid = computed(() => this.transaction().status === 'pago');
  protected readonly overdue = computed(() => isOverdue(this.transaction()));
  protected readonly hue = computed(() => hueColor(this.categoryHue()));
  protected readonly has = (column: TransactionColumn) => this.columns().includes(column);

  protected readonly dueLabel = computed(() => {
    const t = this.transaction();
    if (!t.dueDate) return '';
    if (t.status === 'pago') return `Pago ${formatDay(t.paidAt ?? t.dueDate)}`;
    const days = daysUntil(t.dueDate);
    if (days === 0) return 'Vence hoje';
    if (days === 1) return 'Vence amanhã';
    if (days < 0) return `Venceu ${formatDay(t.dueDate)}`;
    return `Vence ${formatDay(t.dueDate)}`;
  });

  protected readonly installment = computed(() =>
    formatInstallment(this.transaction().installment),
  );
  protected readonly monthLabel = computed(() => formatMonthKey(this.transaction().month, true));

  protected readonly checkLabel = computed(() => {
    const t = this.transaction();
    const verb = t.kind === 'receita' ? 'recebida' : 'paga';
    return this.paid()
      ? `${t.description}: marcar como pendente`
      : `${t.description}: marcar como ${verb}`;
  });

  protected toggle(event: MouseEvent): void {
    event.stopPropagation();
    this.statusChange.emit(this.paid() ? 'pendente' : 'pago');
  }
}
