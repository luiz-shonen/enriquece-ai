import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { EnrIconButtonComponent } from '../actions/enr-icon-button.component';

/**
 * The frame of a form in the side drawer: title and close on top, the form scrolling in the
 * middle, the actions (`[enrDrawerActions]`) fixed at the bottom, in reach of the thumb.
 */
@Component({
  selector: 'enr-drawer-panel',
  standalone: true,
  imports: [EnrIconButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-drawer-panel.component.html',
  styleUrl: './enr-drawer-panel.component.scss',
})
export class EnrDrawerPanelComponent {
  public readonly heading = input.required<string>();
  /** A small line above the heading ("Despesa", "Novembro de 2026"). */
  public readonly eyebrow = input('');
  public readonly testId = input('drawer-panel');
  public readonly closed = output<void>();
}
