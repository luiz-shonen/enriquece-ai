import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EnrIconComponent } from '../actions/enr-icon.component';

export type EnrInsightTone = 'info' | 'warning' | 'success';

/** "Dica do Enriquece aí": a short tip, with an optional title and actions below it. */
@Component({
  selector: 'enr-insight-card',
  standalone: true,
  imports: [EnrIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-insight-card.component.html',
  styleUrl: './enr-insight-card.component.scss',
})
export class EnrInsightCardComponent {
  public readonly label = input('Dica do Enriquece aí');
  /** A bold first line ("Fatura Itaú subiu 30%"); the projected text explains it. */
  public readonly heading = input('');
  /** `warning` for something to act on, `success` for good news, `info` otherwise. */
  public readonly tone = input<EnrInsightTone>('info');
}
