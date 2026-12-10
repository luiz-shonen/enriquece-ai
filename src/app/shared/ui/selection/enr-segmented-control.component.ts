import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { EnrIconComponent, EnrIconName } from '../actions/enr-icon.component';

export interface EnrSegmentedOption<T extends string = string> {
  readonly value: T;
  readonly label: string;
  readonly icon?: EnrIconName;
  readonly testId?: string;
}

/** A few mutually exclusive choices shown side by side (Hick: three options at most is ideal). */
@Component({
  selector: 'enr-segmented-control',
  standalone: true,
  imports: [MatButtonToggleModule, EnrIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-segmented-control.component.html',
  styleUrl: './enr-segmented-control.component.scss',
})
export class EnrSegmentedControlComponent {
  public readonly options = input<readonly EnrSegmentedOption[]>([]);
  public readonly value = input<string | null>(null);
  public readonly ariaLabel = input.required<string>();
  public readonly valueChange = output<string>();

  protected select(value: string): void {
    if (value !== this.value()) {
      this.valueChange.emit(value);
    }
  }
}
