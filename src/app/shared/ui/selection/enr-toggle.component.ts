import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

@Component({
  selector: 'enr-toggle',
  standalone: true,
  imports: [MatSlideToggleModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-toggle.component.html',
  styleUrl: './enr-toggle.component.scss',
})
export class EnrToggleComponent {
  public readonly label = input.required<string>();
  public readonly checked = model(false);
  public readonly disabled = input(false);
  public readonly testId = input<string | null>(null);

  protected updateChecked(checked: boolean): void {
    if (!this.disabled()) {
      this.checked.set(checked);
    }
  }
}
