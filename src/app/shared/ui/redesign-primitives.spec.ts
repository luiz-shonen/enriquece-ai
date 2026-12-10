import { TestBed } from '@angular/core/testing';
import type { Type } from '@angular/core';
import { describe, expect, it, vi } from 'vitest';
import { EnrDateBadgeComponent } from './data-display/enr-date-badge.component';
import { EnrSplitProgressComponent } from './data-display/enr-split-progress.component';
import { EnrFilterBarComponent } from './navigation/enr-filter-bar.component';
import { EnrQuantityStepperComponent } from './forms/enr-quantity-stepper.component';
import { EnrBottomSheetComponent } from './overlays/enr-bottom-sheet.component';
import { EnrInsightCardComponent } from './feedback/enr-insight-card.component';

async function create<T>(component: Type<T>) {
  await TestBed.configureTestingModule({ imports: [component] }).compileComponents();
  return TestBed.createComponent(component);
}

describe('EnrDateBadgeComponent', () => {
  it('shows month and day and announces the full date', async () => {
    const fixture = await create(EnrDateBadgeComponent);
    fixture.componentRef.setInput('date', '2026-08-23T20:00:00');
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.enr-date-badge') as HTMLElement;
    expect(badge.querySelector('.enr-date-badge__month')?.textContent).toBe('AGO');
    expect(badge.querySelector('.enr-date-badge__day')?.textContent).toBe('23');
    expect(badge.getAttribute('aria-label')).toBe('23 de agosto');
  });
});

describe('EnrFilterBarComponent', () => {
  async function bar() {
    const fixture = await create(EnrFilterBarComponent);
    fixture.componentRef.setInput('ariaLabel', 'Filtrar');
    fixture.componentRef.setInput('values', ['all']);
    fixture.componentRef.setInput('options', [
      { id: 'all', label: 'Todos' },
      { id: 'pending', label: 'Pendentes', count: 2, attention: true },
      { id: 'past', label: 'Realizados' },
    ]);
    fixture.detectChanges();
    const changes = vi.fn();
    fixture.componentInstance.valuesChange.subscribe((values) => {
      changes(values);
      fixture.componentRef.setInput('values', values);
      fixture.detectChanges();
    });
    const chip = (index: number) =>
      fixture.nativeElement.querySelectorAll('mat-chip-option')[index] as HTMLElement;
    const toggle = (index: number) => {
      (chip(index).querySelector('button') as HTMLButtonElement).click();
      fixture.detectChanges();
    };
    return { chip, toggle, changes };
  }

  it('starts on "Todos", with the counter on its chip', async () => {
    const { chip } = await bar();
    expect(chip(0).classList).toContain('mat-mdc-chip-selected');
    expect(chip(1).querySelector('.enr-filter-bar__count--attention')?.textContent).toBe('2');
  });

  it('turns "Todos" off when another chip goes on, and lets several be on', async () => {
    const { toggle, changes } = await bar();
    toggle(1);
    expect(changes).toHaveBeenLastCalledWith(['pending']);
    toggle(2);
    expect(changes).toHaveBeenLastCalledWith(['pending', 'past']);
  });

  it('goes back to "Todos" when the last chip goes off or "Todos" is picked', async () => {
    const { toggle, changes } = await bar();
    toggle(1);
    toggle(1);
    expect(changes).toHaveBeenLastCalledWith(['all']);
    toggle(1);
    toggle(2);
    toggle(0);
    expect(changes).toHaveBeenLastCalledWith(['all']);
  });
});

describe('EnrSplitProgressComponent', () => {
  it('splits the bar by person and lists them in the legend', async () => {
    const fixture = await create(EnrSplitProgressComponent);
    fixture.componentRef.setInput('total', 10);
    fixture.componentRef.setInput('segments', [
      { label: 'Ana', value: 4 },
      { label: 'Marta', value: 2 },
    ]);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const segments = element.querySelectorAll<HTMLElement>('.enr-split-progress__segment');
    expect(Array.from(segments).map((segment) => segment.style.inlineSize)).toEqual(['40%', '20%']);
    expect(element.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('6');
    expect(element.querySelectorAll('.enr-split-progress__chip')).toHaveLength(2);
  });
});

describe('EnrQuantityStepperComponent', () => {
  it('stays between min and max', async () => {
    const fixture = await create(EnrQuantityStepperComponent);
    fixture.componentRef.setInput('max', 2);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const plus = element.querySelector('[data-testid="quantity-increase"]') as HTMLButtonElement;
    const minus = element.querySelector('[data-testid="quantity-decrease"]') as HTMLButtonElement;

    expect(minus.disabled).toBe(true);
    plus.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe(2);
    expect(plus.disabled).toBe(true);
  });
});

describe('EnrBottomSheetComponent', () => {
  it('renders only while open and closes on Escape', async () => {
    const fixture = await create(EnrBottomSheetComponent);
    fixture.componentRef.setInput('ariaLabel', 'Eu levo');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();

    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeTruthy();

    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(closed).toHaveBeenCalled();
  });
});

describe('EnrInsightCardComponent', () => {
  it('uses the warning tone when asked', async () => {
    const fixture = await create(EnrInsightCardComponent);
    fixture.componentRef.setInput('tone', 'warning');
    fixture.detectChanges();
    const card = fixture.nativeElement.querySelector('.enr-insight-card') as HTMLElement;
    expect(card.classList).toContain('enr-insight-card--warning');
    expect(card.textContent).toContain('Dica do Enriquece aí');
  });

  it('shows the heading and the success tone', async () => {
    const fixture = await create(EnrInsightCardComponent);
    fixture.componentRef.setInput('tone', 'success');
    fixture.componentRef.setInput('heading', 'Sobram 25% das receitas');
    fixture.detectChanges();
    const card = fixture.nativeElement.querySelector('.enr-insight-card') as HTMLElement;
    expect(card.classList).toContain('enr-insight-card--success');
    expect(card.querySelector('.enr-insight-card__heading')?.textContent).toContain('Sobram 25%');
  });
});
