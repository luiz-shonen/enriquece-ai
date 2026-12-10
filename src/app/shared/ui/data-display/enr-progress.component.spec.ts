import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { EnrProgressComponent } from './enr-progress.component';

describe('EnrProgressComponent', () => {
  it('clamps values to 0 and 100 and exposes progress semantics', async () => {
    await TestBed.configureTestingModule({ imports: [EnrProgressComponent] }).compileComponents();
    const fixture: ComponentFixture<EnrProgressComponent> =
      TestBed.createComponent(EnrProgressComponent);
    fixture.componentRef.setInput('value', 145);
    fixture.detectChanges();

    const progress = fixture.nativeElement.querySelector('[role="progressbar"]') as HTMLElement;
    expect(progress.getAttribute('aria-valuenow')).toBe('100');

    fixture.componentRef.setInput('value', -20);
    fixture.detectChanges();
    expect(progress.getAttribute('aria-valuenow')).toBe('0');
  });

  it('renders semantic variant with gradient opt-out', async () => {
    await TestBed.configureTestingModule({ imports: [EnrProgressComponent] }).compileComponents();
    const fixture: ComponentFixture<EnrProgressComponent> =
      TestBed.createComponent(EnrProgressComponent);
    fixture.componentRef.setInput('value', 67);
    fixture.componentRef.setInput('variant', 'success');
    fixture.componentRef.setInput('gradient', false);
    fixture.detectChanges();

    const progress = fixture.nativeElement.querySelector('mat-progress-bar') as HTMLElement;
    expect(progress.classList.contains('enr-progress--success')).toBe(true);
    expect(progress.classList.contains('enr-progress--gradient')).toBe(false);
  });
});
