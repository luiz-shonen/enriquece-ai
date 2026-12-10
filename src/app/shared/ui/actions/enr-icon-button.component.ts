import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { EnrIconComponent, EnrIconName } from './enr-icon.component';

/** `chip`: outlined like the filter chips, for an action that sits in a row of them. */
export type EnrIconButtonVariant = 'default' | 'danger' | 'primary' | 'chip';

const VALID_VARIANTS: ReadonlySet<EnrIconButtonVariant> = new Set([
  'default',
  'danger',
  'primary',
  'chip',
]);

/** A trash can is always a destructive action, so it is always red. */
const TRASH_ICONS: ReadonlySet<EnrIconName> = new Set(['delete', 'delete_outline']);

function normalizeVariant(value: unknown): EnrIconButtonVariant {
  return typeof value === 'string' && VALID_VARIANTS.has(value as EnrIconButtonVariant)
    ? (value as EnrIconButtonVariant)
    : 'default';
}

@Component({
  selector: 'enr-icon-button',
  standalone: true,
  imports: [MatButtonModule, MatTooltipModule, EnrIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-icon-button.component.html',
  styleUrl: './enr-icon-button.component.scss',
})
export class EnrIconButtonComponent {
  public readonly ariaLabel = input.required<string>();
  public readonly icon = input.required<EnrIconName>();
  public readonly variant = input<EnrIconButtonVariant, unknown>('default', {
    transform: normalizeVariant,
  });
  public readonly disabled = input(false);
  public readonly gradient = input(false);
  /** Overrides the icon colour (e.g. `var(--enr-income)` on a "paid" check). */
  public readonly color = input<string | null>(null);
  /** For a toggle (paid / pending): announced as pressed or not. */
  public readonly ariaPressed = input<boolean | null>(null);
  public readonly testId = input('');
  /**
   * Material tooltip. An icon alone does not say what it does, so it defaults to the
   * ariaLabel; pass '' to turn it off.
   */
  public readonly tooltip = input<string | null>(null);
  protected readonly tooltipText = computed(() => this.tooltip() ?? this.ariaLabel());
  public readonly pressed = output<MouseEvent>();

  protected readonly tone = computed<EnrIconButtonVariant>(() =>
    TRASH_ICONS.has(this.icon()) ? 'danger' : this.variant(),
  );

  protected readonly isDisabled = computed(() => this.disabled());

  protected activate(event: MouseEvent): void {
    if (!this.isDisabled()) {
      this.pressed.emit(event);
    }
  }
}
