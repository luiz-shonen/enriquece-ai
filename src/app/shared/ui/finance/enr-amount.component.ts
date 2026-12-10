import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type EnrAmountTone = 'income' | 'expense' | 'neutral' | 'auto';
export type EnrAmountSize = 'sm' | 'md' | 'lg';

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/**
 * A money value in cents: "R$ 3.390,54". With `kind`, it carries its sign and colour
 * ("− R$ 52,00" in coral for a despesa, "+ R$ 5.500,00" in green for a receita); `auto`
 * colours a balance by its sign. Digits are tabular so columns of values line up.
 */
@Component({
  selector: 'enr-amount',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-amount.component.html',
  styleUrl: './enr-amount.component.scss',
})
export class EnrAmountComponent {
  public readonly cents = input.required<number>();
  /** A despesa or receita: adds the sign and its colour. */
  public readonly kind = input<'despesa' | 'receita' | null>(null);
  public readonly tone = input<EnrAmountTone>('neutral');
  public readonly size = input<EnrAmountSize>('md');
  /** Muted (a paid bill in a list of pending ones). */
  public readonly muted = input(false);

  protected readonly resolvedTone = computed<Exclude<EnrAmountTone, 'auto'>>(() => {
    const kind = this.kind();
    if (kind) return kind === 'receita' ? 'income' : 'expense';
    const tone = this.tone();
    if (tone !== 'auto') return tone;
    return this.cents() < 0 ? 'expense' : this.cents() > 0 ? 'income' : 'neutral';
  });

  protected readonly text = computed(() => {
    const kind = this.kind();
    const value = BRL.format(Math.abs(this.cents()) / 100);
    if (kind) return `${kind === 'receita' ? '+' : '−'} ${value}`;
    return this.cents() < 0 ? `− ${value}` : value;
  });
}
