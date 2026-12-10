import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

/** Centered spinner with a visible, announced message for a loading region. */
@Component({
  selector: 'enr-loading-state',
  imports: [MatProgressSpinnerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-loading-state.component.html',
  styleUrl: './enr-loading-state.component.scss',
})
export class EnrLoadingStateComponent {
  public readonly label = input.required<string>();
}
