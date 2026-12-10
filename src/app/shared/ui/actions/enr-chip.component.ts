import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatChipsModule } from '@angular/material/chips';

export type EnrChipVariant = 'default' | 'primary' | 'success' | 'warning' | 'accent';

const VALID_VARIANTS: ReadonlySet<EnrChipVariant> = new Set([
  'default',
  'primary',
  'success',
  'warning',
  'accent',
]);

function normalizeVariant(value: unknown): EnrChipVariant {
  return typeof value === 'string' && VALID_VARIANTS.has(value as EnrChipVariant)
    ? (value as EnrChipVariant)
    : 'default';
}

@Component({
  selector: 'enr-chip',
  standalone: true,
  imports: [MatChipsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-chip.component.html',
  styleUrl: './enr-chip.component.scss',
})
export class EnrChipComponent {
  public readonly label = input.required<string>();
  public readonly variant = input<EnrChipVariant, unknown>('default', {
    transform: normalizeVariant,
  });
  public readonly selectable = input(false);
  public readonly selected = input(false);
  public readonly disabled = input(false);
  public readonly gradient = input(true);
  public readonly testId = input<string | null>(null);
  public readonly selectionChange = output<boolean>();

  protected select(): void {
    if (this.selectable() && !this.disabled()) {
      this.selectionChange.emit(!this.selected());
    }
  }
}
