import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EnrSurfaceComponent } from '../surface/enr-surface.component';

@Component({
  selector: 'enr-metric-card',
  standalone: true,
  imports: [EnrSurfaceComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-metric-card.component.html',
  styleUrl: './enr-metric-card.component.scss',
})
export class EnrMetricCardComponent {
  public readonly label = input.required<string>();
  public readonly value = input.required<string>();
  public readonly description = input('');
  public readonly trend = input('');
  public readonly atmosphere = input(false);
  public readonly gradient = input(true);
}
