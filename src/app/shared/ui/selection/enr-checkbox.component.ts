import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';

@Component({
  selector: 'enr-checkbox',
  standalone: true,
  imports: [MatCheckboxModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-checkbox.component.html',
  styleUrl: './enr-checkbox.component.scss',
})
export class EnrCheckboxComponent {
  /** A short accessible label when projected content is not sufficient. */
  public readonly label = input('');
  public readonly ariaLabel = input<string | null>(null);
  public readonly checked = model(false);
  public readonly indeterminate = input(false);
  public readonly disabled = input(false);
  public readonly testId = input<string | null>(null);

  protected updateChecked(checked: boolean): void {
    if (!this.disabled()) {
      this.checked.set(checked);
    }
  }
}
