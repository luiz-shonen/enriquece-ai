import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { EnrBadgeComponent } from './enr-badge.component';

describe('EnrBadgeComponent', () => {
  it('renders a label and optional icon with semantic variant', async () => {
    await TestBed.configureTestingModule({ imports: [EnrBadgeComponent] }).compileComponents();
    const fixture: ComponentFixture<EnrBadgeComponent> = TestBed.createComponent(EnrBadgeComponent);
    fixture.componentRef.setInput('label', 'Novo');
    fixture.componentRef.setInput('icon', 'check_circle');
    fixture.componentRef.setInput('variant', 'success');
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.enr-badge') as HTMLElement;
    expect(badge.textContent).toContain('Novo');
    expect(badge.classList.contains('enr-badge--success')).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('check_circle');
  });

  it('paints a category in its own hue and falls back to default for unknown variants', async () => {
    await TestBed.configureTestingModule({ imports: [EnrBadgeComponent] }).compileComponents();
    const fixture: ComponentFixture<EnrBadgeComponent> = TestBed.createComponent(EnrBadgeComponent);
    fixture.componentRef.setInput('label', 'Mercado');
    fixture.componentRef.setInput('variant', 'cat-festa' as never);
    fixture.componentRef.setInput('hue', 'var(--enr-hue-lime)');
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.enr-badge') as HTMLElement;
    expect(badge.textContent).toContain('Mercado');
    expect(badge.classList.contains('enr-badge--default')).toBe(true);
    expect(badge.classList.contains('enr-badge--category')).toBe(true);
  });

  it('supports secondary variant', async () => {
    await TestBed.configureTestingModule({ imports: [EnrBadgeComponent] }).compileComponents();
    const fixture: ComponentFixture<EnrBadgeComponent> = TestBed.createComponent(EnrBadgeComponent);
    fixture.componentRef.setInput('label', 'Secundário');
    fixture.componentRef.setInput('variant', 'secondary');
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.enr-badge') as HTMLElement;
    expect(badge.classList.contains('enr-badge--secondary')).toBe(true);
  });

  it('falls back to default variant when given an unknown variant', async () => {
    await TestBed.configureTestingModule({ imports: [EnrBadgeComponent] }).compileComponents();
    const fixture: ComponentFixture<EnrBadgeComponent> = TestBed.createComponent(EnrBadgeComponent);
    fixture.componentRef.setInput('label', 'Desconhecido');
    fixture.componentRef.setInput('variant', 'invalid-variant' as never);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.enr-badge') as HTMLElement;
    expect(badge.classList.contains('enr-badge--default')).toBe(true);
  });
});
