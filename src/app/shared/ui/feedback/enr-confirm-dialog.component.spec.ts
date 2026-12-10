import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { describe, expect, it, vi } from 'vitest';
import { EnrConfirmDialogComponent, EnrConfirmDialogData } from './enr-confirm-dialog.component';

const DATA: EnrConfirmDialogData = {
  title: 'Publicar evento',
  message: 'Deseja publicar este evento agora?',
  confirmLabel: 'Publicar',
};

describe('EnrConfirmDialogComponent', () => {
  it('renders typed dialog data with accessible actions', async () => {
    await TestBed.configureTestingModule({
      imports: [EnrConfirmDialogComponent, MatDialogModule],
      providers: [
        provideNoopAnimations(),
        { provide: MAT_DIALOG_DATA, useValue: DATA },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
      ],
    }).compileComponents();
    const fixture: ComponentFixture<EnrConfirmDialogComponent> =
      TestBed.createComponent(EnrConfirmDialogComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Publicar evento');
    expect(
      fixture.nativeElement
        .querySelector('[data-testid="enr-confirm-dialog"]')
        ?.getAttribute('role'),
    ).toBe('alertdialog');
    const submit = fixture.nativeElement.querySelector(
      '[data-testid="enr-confirm-submit"]',
    ) as HTMLElement;
    expect(submit.textContent).toContain('Publicar');
    expect(submit.classList.contains('enr-button__control--primary')).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Voltar');
  });

  it('marks a danger action with a red confirm button, its icon and its own labels', async () => {
    await TestBed.configureTestingModule({
      imports: [EnrConfirmDialogComponent, MatDialogModule],
      providers: [
        provideNoopAnimations(),
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            title: 'Cancelar evento',
            message: 'Os convidados serão avisados.',
            confirmLabel: 'Cancelar evento',
            cancelLabel: 'Manter evento',
            tone: 'danger',
            icon: 'cancel',
          } satisfies EnrConfirmDialogData,
        },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(EnrConfirmDialogComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const dialog = element.querySelector('[data-testid="enr-confirm-dialog"]') as HTMLElement;
    expect(dialog.classList.contains('enr-confirm-dialog--danger')).toBe(true);
    expect(dialog.getAttribute('aria-labelledby')).toBe('enr-confirm-dialog-title');
    const submit = element.querySelector('[data-testid="enr-confirm-submit"]') as HTMLElement;
    expect(submit.classList.contains('enr-button__control--danger')).toBe(true);
    expect(submit.textContent).toContain('cancel');
    expect(element.querySelector('[data-testid="enr-confirm-cancel"]')?.textContent).toContain(
      'Manter evento',
    );
  });

  it('closes with true for confirm and false for cancel', async () => {
    const close = vi.fn();
    await TestBed.configureTestingModule({
      imports: [EnrConfirmDialogComponent, MatDialogModule],
      providers: [
        provideNoopAnimations(),
        { provide: MAT_DIALOG_DATA, useValue: DATA },
        { provide: MatDialogRef, useValue: { close } },
      ],
    }).compileComponents();
    const fixture: ComponentFixture<EnrConfirmDialogComponent> =
      TestBed.createComponent(EnrConfirmDialogComponent);
    fixture.detectChanges();

    (
      fixture.nativeElement.querySelector('[data-testid="enr-confirm-cancel"]') as HTMLButtonElement
    ).click();
    expect(close).toHaveBeenCalledWith(false);
    (
      fixture.nativeElement.querySelector('[data-testid="enr-confirm-submit"]') as HTMLButtonElement
    ).click();
    expect(close).toHaveBeenCalledWith(true);
  });
});
