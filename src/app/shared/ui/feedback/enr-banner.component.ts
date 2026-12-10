import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { EnrIconComponent, EnrIconName } from '../actions/enr-icon.component';
import { EnrIconButtonComponent } from '../actions/enr-icon-button.component';
import { EnrButtonComponent } from '../actions/enr-button.component';
import type { FeedbackVariant } from './feedback-snackbar.component';

@Component({
  selector: 'enr-banner',
  imports: [EnrButtonComponent, EnrIconButtonComponent, EnrIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './enr-banner.component.html',
  styleUrl: './enr-banner.component.scss',
})
export class EnrBannerComponent {
  public readonly message = input.required<string>();
  public readonly variant = input<FeedbackVariant>('info');
  public readonly icon = input<EnrIconName | null>(null);
  /**
   * An action at the end ("Desfazer"): its icon and label from a tablet up, the icon alone on a
   * phone, so the message keeps the room. None when null.
   */
  public readonly actionLabel = input<string | null>(null);
  public readonly actionIcon = input<EnrIconName | null>(null);
  public readonly action = output<void>();
  /** A discreet ✕ that only hides the banner, named by this label; none when null. */
  public readonly dismissLabel = input<string | null>(null);
  public readonly dismissed = output<void>();
}
