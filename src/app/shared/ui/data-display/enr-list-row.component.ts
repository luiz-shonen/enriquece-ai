import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * One tappable row of a list (an entry, a fixed entry, a category): the whole row is one
 * button, at least 48px tall, with a hover tint and focus ring. `[enrRowLeading]` content sits
 * before the button (its own control, e.g. a "paid" toggle), `[enrRowTrailing]` at its end.
 */
@Component({
  selector: 'enr-list-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-list-row.component.html',
  styleUrl: './enr-list-row.component.scss',
})
export class EnrListRowComponent {
  public readonly testId = input<string | null>(null);
  public readonly ariaLabel = input<string | null>(null);
  /** Dimmed (a paused fixed entry, a paid bill). */
  public readonly muted = input(false);
  public readonly pressed = output<void>();
}
