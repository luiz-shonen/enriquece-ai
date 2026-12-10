import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { DesignSystemFoundationExamples } from '../../core/models';
import {
  EnrAmountComponent,
  EnrBarListComponent,
  EnrIconComponent,
  EnrMonthChartComponent,
  EnrSurfaceComponent,
} from '../../shared/ui';
import { DesignSystemCodeExampleComponent } from './design-system-code-example.component';

/** Foundations part of the showcase: colours, typography, icons, money, tokens and spacing. */
@Component({
  selector: 'app-design-system-foundations',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DesignSystemCodeExampleComponent,
    EnrAmountComponent,
    EnrBarListComponent,
    EnrIconComponent,
    EnrMonthChartComponent,
    EnrSurfaceComponent,
  ],
  templateUrl: './design-system-foundations.component.html',
  styleUrl: './design-system-foundations.component.scss',
})
export class DesignSystemFoundationsComponent {
  readonly examples = input.required<DesignSystemFoundationExamples>();
}
