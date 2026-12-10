import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EnrIconComponent, EnrIconName } from '../actions/enr-icon.component';

@Component({
  selector: 'enr-section',
  standalone: true,
  imports: [EnrIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-section.component.html',
  styleUrl: './enr-section.component.scss',
  // `title` is an input, not the native tooltip that would repeat the heading on hover.
  host: { '[attr.title]': 'null' },
})
export class EnrSectionComponent {
  /** Section heading rendered inside <h2>. */
  public readonly title = input.required<string>();

  /** Optional leading icon name. */
  public readonly icon = input<EnrIconName>();

  /** Optional numerical badge count (e.g. number of guests, items, or events). */
  public readonly count = input<number>();
}
