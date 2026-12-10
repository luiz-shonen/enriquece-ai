import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type EnrLogoSize = 'md' | 'lg';

/**
 * Growing-bars mark plus the "Enriquece aí" wordmark in the brand gradient. The mark is an
 * inline SVG animated with CSS only (no asset, no script) and still under reduced motion.
 */
@Component({
  selector: 'enr-logo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-logo.component.html',
  styleUrl: './enr-logo.component.scss',
})
export class EnrLogoComponent {
  public readonly size = input<EnrLogoSize>('md');
  /** The bars grow and a coin drops in every few seconds. */
  public readonly animated = input(true);
  /** On a phone, only the mark: the header has no room for the name beside its buttons. */
  public readonly markOnPhone = input(false);
}
