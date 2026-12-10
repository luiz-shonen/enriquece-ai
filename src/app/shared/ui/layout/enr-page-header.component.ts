import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EnrIconComponent, EnrIconName } from '../actions/enr-icon.component';

@Component({
  selector: 'enr-page-header',
  standalone: true,
  imports: [EnrIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-page-header.component.html',
  styleUrl: './enr-page-header.component.scss',
  // `title` is an input, not the native tooltip that would repeat the heading on hover.
  host: { '[attr.title]': 'null' },
})
export class EnrPageHeaderComponent {
  /** Primary page title rendered inside <h1>. */
  public readonly title = input.required<string>();

  /** Optional descriptive subtitle. */
  public readonly subtitle = input<string>();

  /** Optional leading icon name. */
  public readonly icon = input<EnrIconName>();

  /** Words appended to the title in the leaf-green highlight ("Olá, **Jéssica**"). */
  public readonly highlight = input<string | null>(null);

  /** Whether the title applies the signature brand gradient styling. Defaults to false. */
  public readonly gradient = input<boolean>(false);
}
