import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EnrIconComponent, EnrIconName } from '../actions/enr-icon.component';
import { EnrSurfaceComponent } from '../surface/enr-surface.component';

@Component({
  selector: 'enr-empty-state',
  standalone: true,
  imports: [EnrIconComponent, EnrSurfaceComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-empty-state.component.html',
  styleUrl: './enr-empty-state.component.scss',
  // `title` is an input, not the native tooltip that would repeat the heading on hover.
  host: { '[attr.title]': 'null' },
})
export class EnrEmptyStateComponent {
  /** Icon name to display. Defaults to 'info'. */
  public readonly icon = input<EnrIconName>('info');

  /** Primary empty state heading. */
  public readonly title = input.required<string>();

  /** Optional descriptive explanation. */
  public readonly description = input<string>();
}
