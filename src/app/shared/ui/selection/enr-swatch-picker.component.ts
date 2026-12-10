import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { EnrIconComponent } from '../actions/enr-icon.component';

export interface EnrSwatchOption {
  readonly value: string;
  /** Read by screen readers ("Verde-água"). */
  readonly label: string;
  /** Any CSS colour, e.g. `var(--enr-hue-teal)`. */
  readonly color: string;
}

/** Picks one colour: a row of round 48px swatches, the chosen one checked (a radio group). */
@Component({
  selector: 'enr-swatch-picker',
  standalone: true,
  imports: [EnrIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-swatch-picker.component.html',
  styleUrl: './enr-swatch-picker.component.scss',
})
export class EnrSwatchPickerComponent {
  public readonly label = input('Cor');
  public readonly options = input.required<readonly EnrSwatchOption[]>();
  public readonly value = input.required<string>();
  public readonly valueChange = output<string>();
}
