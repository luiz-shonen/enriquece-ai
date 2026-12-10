import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EnrIconComponent, EnrIconName } from '../actions/enr-icon.component';

export type EnrBadgeVariant =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'danger';

const VALID_VARIANTS: ReadonlySet<EnrBadgeVariant> = new Set([
  'default',
  'primary',
  'secondary',
  'success',
  'warning',
  'danger',
]);

function normalizeVariant(value: unknown): EnrBadgeVariant {
  if (typeof value !== 'string') return 'default';
  return VALID_VARIANTS.has(value as EnrBadgeVariant) ? (value as EnrBadgeVariant) : 'default';
}

@Component({
  selector: 'enr-badge',
  standalone: true,
  imports: [EnrIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-badge.component.html',
  styleUrl: './enr-badge.component.scss',
})
export class EnrBadgeComponent {
  public readonly label = input.required<string>();
  public readonly icon = input<EnrIconName | null>(null);
  public readonly variant = input<EnrBadgeVariant, unknown>('default', {
    transform: normalizeVariant,
  });
  public readonly gradient = input(true);
  /** Rounded, sentence-case counter ("Faltam 6 un.") instead of the uppercase tag. */
  public readonly pill = input(false);
  /** A category tag in its own colour (any CSS colour, e.g. `var(--enr-hue-teal)`): tinted fill, text and outline. */
  public readonly hue = input<string | null>(null);
}
