import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { MatRadioModule } from '@angular/material/radio';

export interface EnrRadioOption {
  readonly label: string;
  readonly value: string;
  readonly disabled?: boolean;
}

@Component({
  selector: 'enr-radio-group',
  standalone: true,
  imports: [MatRadioModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-radio-group.component.html',
  styleUrl: './enr-radio-group.component.scss',
})
export class EnrRadioGroupComponent {
  public readonly label = input.required<string>();
  public readonly options = input<readonly EnrRadioOption[]>([]);
  public readonly value = model<string | null>(null);
  public readonly disabled = input(false);

  protected updateValue(value: string): void {
    if (!this.disabled()) {
      this.value.set(value);
    }
  }
}
