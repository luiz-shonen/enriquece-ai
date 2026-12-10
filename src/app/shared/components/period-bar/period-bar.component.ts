import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import type { Period, PeriodKind } from '../../../core/models';
import { PeriodService } from '../../../core/services';
import { PERIOD_KIND_LABELS, periodContaining, shiftPeriod } from '../../../core/utils';
import { EnrChipComponent, EnrPeriodSwitcherComponent, type EnrSegmentedOption } from '../../ui';

const KINDS: readonly EnrSegmentedOption[] = (['mes', 'trimestre', 'semestre', 'ano'] as const).map(
  (kind) => ({ value: kind, label: PERIOD_KIND_LABELS[kind], testId: `period-${kind}` }),
);

interface Preset {
  readonly id: string;
  readonly label: string;
  readonly period: () => Period;
}

/** The views of the old Notion sheet, one tap away. */
const PRESETS: readonly Preset[] = [
  { id: 'este-mes', label: 'Este mês', period: () => periodContaining('mes') },
  {
    id: 'mes-que-vem',
    label: 'Mês que vem',
    period: () => shiftPeriod(periodContaining('mes'), 1),
  },
  { id: 'proximos-6', label: 'Próximos 6 meses', period: () => periodContaining('seis-meses') },
  { id: 'ano-atual', label: 'Ano atual', period: () => periodContaining('ano') },
];

function samePeriod(a: Period, b: Period): boolean {
  return a.kind === b.kind && a.year === b.year && a.index === b.index;
}

/** The period on screen: quick views plus month / quarter / half / year with arrows. */
@Component({
  selector: 'app-period-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EnrChipComponent, EnrPeriodSwitcherComponent],
  templateUrl: './period-bar.component.html',
  styleUrl: './period-bar.component.scss',
})
export class PeriodBarComponent {
  protected readonly periods = inject(PeriodService);
  protected readonly kinds = KINDS;
  protected readonly presets = PRESETS;

  protected readonly activePreset = computed(() => {
    const period = this.periods.period();
    return PRESETS.find((p) => samePeriod(p.period(), period))?.id ?? null;
  });

  protected pick(preset: Preset): void {
    this.periods.set(preset.period());
  }

  protected changeKind(kind: string): void {
    this.periods.setKind(kind as PeriodKind);
  }
}
