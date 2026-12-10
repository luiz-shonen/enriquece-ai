import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { EnrMetricCardComponent } from './enr-metric-card.component';

describe('EnrMetricCardComponent', () => {
  it('renders label, value, description and trend on a semantic surface', async () => {
    await TestBed.configureTestingModule({ imports: [EnrMetricCardComponent] }).compileComponents();
    const fixture: ComponentFixture<EnrMetricCardComponent> =
      TestBed.createComponent(EnrMetricCardComponent);
    fixture.componentRef.setInput('label', 'Confirmações');
    fixture.componentRef.setInput('value', '42');
    fixture.componentRef.setInput('description', 'nesta semana');
    fixture.componentRef.setInput('trend', '+18%');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Confirmações');
    expect(fixture.nativeElement.textContent).toContain('42');
    expect(fixture.nativeElement.textContent).toContain('+18%');
    expect(fixture.nativeElement.querySelector('enr-surface')).toBeTruthy();
  });

  it('exposes atmosphere and gradient opt-out as typed component inputs', async () => {
    await TestBed.configureTestingModule({ imports: [EnrMetricCardComponent] }).compileComponents();
    const fixture: ComponentFixture<EnrMetricCardComponent> =
      TestBed.createComponent(EnrMetricCardComponent);
    fixture.componentRef.setInput('label', 'Convites');
    fixture.componentRef.setInput('value', '6');
    fixture.componentRef.setInput('atmosphere', true);
    fixture.componentRef.setInput('gradient', false);
    fixture.detectChanges();

    expect(
      fixture.nativeElement
        .querySelector('.enr-surface')
        ?.classList.contains('enr-surface--atmosphere'),
    ).toBe(true);
    expect(
      fixture.nativeElement
        .querySelector('.enr-metric-card')
        ?.classList.contains('enr-metric-card--gradient'),
    ).toBe(false);
  });
});
