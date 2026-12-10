import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  input,
  output,
} from '@angular/core';
import { MatTableModule } from '@angular/material/table';

export interface EnrDataColumn<Row> {
  readonly id: string;
  readonly label: string;
  readonly value: (row: Row) => string;
  readonly ariaLabel?: string;
  /** Renders the cell instead of `value` (a badge, an amount); `value` stays for sorting/reading. */
  readonly cell?: TemplateRef<{ $implicit: Row }>;
  /** `end` for amounts, so their digits line up. */
  readonly align?: 'start' | 'end';
}

@Component({
  selector: 'enr-data-table',
  standalone: true,
  imports: [MatTableModule, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-data-table.component.html',
  styleUrl: './enr-data-table.component.scss',
})
export class EnrDataTableComponent<Row> {
  public readonly rows = input<readonly Row[]>([]);
  public readonly columns = input.required<readonly EnrDataColumn<Row>[]>();
  public readonly actionTemplate = input<TemplateRef<{ $implicit: Row }> | null>(null);
  public readonly actionLabel = input('Ações');
  public readonly ariaLabel = input('Tabela de dados');
  public readonly rowActivated = output<Row>();

  protected readonly displayedColumns = computed(() => [
    ...this.columns().map((column) => column.id),
    ...(this.actionTemplate() ? ['actions'] : []),
  ]);

  protected activate(row: Row): void {
    this.rowActivated.emit(row);
  }
}
