import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

export interface EnrBarListItem {
  readonly id: string;
  readonly label: string;
  /** Any CSS colour, e.g. `var(--enr-hue-teal)`. */
  readonly color: string;
  readonly value: number;
  /** What is written at the end of the row ("R$ 1.200,00"). */
  readonly valueLabel: string;
  /** A small line under the bar ("38% · 4 lançamentos"). */
  readonly caption?: string;
  /** Draws a mark where the bar should stop (a budget), in the same scale as `value`. */
  readonly limit?: number;
}

/**
 * Ranked horizontal bars ("Para onde foi o dinheiro"): each row a label, its bar in its own
 * colour and the value; the longest bar fills the row. Rows can be activated (filter by it).
 */
@Component({
  selector: 'enr-bar-list',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-bar-list.component.html',
  styleUrl: './enr-bar-list.component.scss',
})
export class EnrBarListComponent {
  public readonly items = input<readonly EnrBarListItem[]>([]);
  public readonly ariaLabel = input('Valores por item');
  /** Rows are buttons that emit `itemActivated`. */
  public readonly interactive = input(false);
  public readonly itemActivated = output<EnrBarListItem>();

  protected readonly max = computed(() =>
    Math.max(1, ...this.items().map((item) => Math.max(item.value, item.limit ?? 0))),
  );

  protected width(value: number): string {
    return `${Math.max(2, Math.round((value / this.max()) * 100))}%`;
  }
}
