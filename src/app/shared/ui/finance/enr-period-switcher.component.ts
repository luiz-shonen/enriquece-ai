import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { EnrIconButtonComponent } from '../actions/enr-icon-button.component';
import {
  EnrSegmentedControlComponent,
  type EnrSegmentedOption,
} from '../selection/enr-segmented-control.component';

/**
 * Picks the period on screen: Mês / Trimestre / Semestre / Ano, and arrows to the period before
 * or after. Presentational: the page owns the period and turns the outputs into a new one.
 */
@Component({
  selector: 'enr-period-switcher',
  standalone: true,
  imports: [EnrIconButtonComponent, EnrSegmentedControlComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-period-switcher.component.html',
  styleUrl: './enr-period-switcher.component.scss',
})
export class EnrPeriodSwitcherComponent {
  public readonly kinds = input.required<readonly EnrSegmentedOption[]>();
  public readonly kind = input.required<string>();
  /** "Novembro de 2026". */
  public readonly label = input.required<string>();
  /** A small line under the label ("Período atual"). */
  public readonly caption = input('');
  public readonly kindChange = output<string>();
  /** -1 for the period before, +1 for the one after. */
  public readonly step = output<number>();
}
