import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable, map } from 'rxjs';
import type { EnrDialogChoice } from '../../../core/models';
import { EnrConfirmDialogComponent, EnrConfirmDialogData } from './enr-confirm-dialog.component';

@Injectable({ providedIn: 'root' })
export class EnrDialogService {
  private readonly dialog = inject(MatDialog);

  public confirm(data: EnrConfirmDialogData): Observable<boolean> {
    return this.open(data).pipe(map((result) => result === true));
  }

  /** Like `confirm`, with a second way forward (`extraLabel`): which button was pressed. */
  public choose(data: EnrConfirmDialogData): Observable<EnrDialogChoice> {
    return this.open(data).pipe(
      map((result) => (result === true ? 'confirm' : result === 'extra' ? 'extra' : 'cancel')),
    );
  }

  private open(data: EnrConfirmDialogData): Observable<unknown> {
    return this.dialog
      .open(EnrConfirmDialogComponent, {
        data,
        panelClass: 'enr-confirm-dialog-panel',
        width: '480px',
        maxWidth: 'calc(100vw - 32px)',
        autoFocus: 'dialog',
      })
      .afterClosed();
  }
}
