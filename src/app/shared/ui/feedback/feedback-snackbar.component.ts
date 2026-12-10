import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MAT_SNACK_BAR_DATA } from '@angular/material/snack-bar';
import { EnrIconComponent, type EnrIconName } from '../actions/enr-icon.component';

export type FeedbackVariant = 'success' | 'error' | 'info';

export interface FeedbackSnackbarData {
  readonly message: string;
  readonly variant: FeedbackVariant;
}

const FEEDBACK_ICON: Readonly<Record<FeedbackVariant, EnrIconName>> = {
  success: 'check_circle',
  error: 'error',
  info: 'info',
};

const FEEDBACK_ICON_COLOR: Readonly<Record<FeedbackVariant, string>> = {
  success: 'currentColor',
  error: 'currentColor',
  info: 'currentColor',
};

@Component({
  selector: 'enr-feedback-snackbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EnrIconComponent],
  templateUrl: './feedback-snackbar.component.html',
  styleUrl: './feedback-snackbar.component.scss',
})
export class FeedbackSnackbarComponent {
  protected readonly data = inject<FeedbackSnackbarData>(MAT_SNACK_BAR_DATA);
  protected readonly icon = computed(() => FEEDBACK_ICON[this.data.variant]);
  protected readonly iconColor = computed(() => FEEDBACK_ICON_COLOR[this.data.variant]);
}
