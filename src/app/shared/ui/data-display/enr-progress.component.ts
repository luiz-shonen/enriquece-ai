import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatProgressBarModule } from '@angular/material/progress-bar';

export type EnrProgressVariant = 'primary' | 'success' | 'warning';

function clampValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(100, Math.max(0, value))
    : 0;
}

@Component({
  selector: 'enr-progress',
  standalone: true,
  imports: [MatProgressBarModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-progress.component.html',
  styleUrl: './enr-progress.component.scss',
})
export class EnrProgressComponent {
  public readonly value = input<number, unknown>(0, { transform: clampValue });
  public readonly variant = input<EnrProgressVariant>('primary');
  public readonly gradient = input(true);
  public readonly ariaLabel = input('Progresso');
}
