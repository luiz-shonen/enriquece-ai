import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export interface EnrMonthChartPoint {
  /** "nov/26". */
  readonly label: string;
  readonly income: number;
  readonly expense: number;
  /** "Receitas R$ 14.417,28 · Despesas R$ 18.639,52", read by screen readers. */
  readonly description: string;
}

/**
 * Receitas and despesas side by side, one pair of columns per month, on one shared scale.
 * Green is receita and coral is despesa, as everywhere in the app; a legend names them.
 */
@Component({
  selector: 'enr-month-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-month-chart.component.html',
  styleUrl: './enr-month-chart.component.scss',
})
export class EnrMonthChartComponent {
  public readonly points = input<readonly EnrMonthChartPoint[]>([]);
  public readonly ariaLabel = input('Receitas e despesas por mês');

  private readonly max = computed(() =>
    Math.max(1, ...this.points().map((p) => Math.max(p.income, p.expense))),
  );

  protected height(value: number): string {
    return `${Math.round((value / this.max()) * 100)}%`;
  }
}
