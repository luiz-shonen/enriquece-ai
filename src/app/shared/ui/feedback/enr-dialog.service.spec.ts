import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { EnrDialogService } from './enr-dialog.service';

describe('EnrDialogService', () => {
  it('maps dialog closing values to a boolean confirmation result', () => {
    const open = vi.fn().mockReturnValue({ afterClosed: () => of(true) });
    TestBed.configureTestingModule({
      providers: [EnrDialogService, { provide: MatDialog, useValue: { open } }],
    });
    const service = TestBed.inject(EnrDialogService);
    let result: boolean | undefined;
    service.confirm({ title: 'Excluir', message: 'Confirmar exclusão?' }).subscribe((value) => {
      result = value;
    });

    expect(result).toBe(true);
    expect(open).toHaveBeenCalledOnce();
  });
});
