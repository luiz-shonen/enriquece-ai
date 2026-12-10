import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type EnrSkeletonShape = 'rect' | 'circle';

/** Pulsing placeholder. The consumer sizes the host (width/height) through its own layout class. */
@Component({
  selector: 'enr-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-skeleton.component.html',
  styleUrl: './enr-skeleton.component.scss',
  host: {
    'aria-hidden': 'true',
    '[class.enr-skeleton--circle]': "shape() === 'circle'",
  },
})
export class EnrSkeletonComponent {
  public readonly shape = input<EnrSkeletonShape>('rect');
}
