import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { EnrConfirmDialogData } from '../../../core/models';
import { EnrButtonComponent } from '../actions/enr-button.component';
import type { EnrIconName } from '../actions/enr-icon.component';

export type { EnrConfirmDialogData };

/**
 * Asks before an action. With `tone: 'danger'` (deleting, removing, cancelling) it shows
 * a red badge and a red confirm button, so the risk reads before the words do.
 */
@Component({
  selector: 'enr-confirm-dialog',
  standalone: true,
  imports: [MatDialogModule, EnrButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  templateUrl: './enr-confirm-dialog.component.html',
  styleUrl: './enr-confirm-dialog.component.scss',
})
export class EnrConfirmDialogComponent {
  public readonly data = inject<EnrConfirmDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef =
    inject<MatDialogRef<EnrConfirmDialogComponent, boolean | 'extra'>>(MatDialogRef);

  protected readonly isDanger = this.data.tone === 'danger';
  protected readonly icon: EnrIconName =
    this.data.icon ?? (this.isDanger ? 'delete_outline' : 'info');

  protected cancel(): void {
    this.dialogRef.close(false);
  }
  protected confirm(): void {
    this.dialogRef.close(true);
  }
  protected extra(): void {
    this.dialogRef.close('extra');
  }
}
