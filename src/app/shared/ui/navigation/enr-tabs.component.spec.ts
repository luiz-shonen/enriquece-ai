import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { EnrTabItem, EnrTabsComponent } from './enr-tabs.component';

const TABS: readonly EnrTabItem[] = [
  { id: 'summary', label: 'Resumo', content: 'Resumo do evento' },
  { id: 'guests', label: 'Convidados', content: 'Lista de convidados' },
];

describe('EnrTabsComponent', () => {
  it('renders typed tab items and exposes the selected-id model', async () => {
    await TestBed.configureTestingModule({ imports: [EnrTabsComponent] }).compileComponents();
    const fixture: ComponentFixture<EnrTabsComponent> = TestBed.createComponent(EnrTabsComponent);
    fixture.componentRef.setInput('items', TABS);
    fixture.componentRef.setInput('selectedId', 'guests');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Resumo');
    expect(fixture.nativeElement.textContent).toContain('Convidados');
    expect(fixture.componentInstance.selectedId()).toBe('guests');
    expect(fixture.nativeElement.textContent).toContain('Lista de convidados');
  });

  it('emits a typed selection change and accepts gradient opt-out', async () => {
    await TestBed.configureTestingModule({ imports: [EnrTabsComponent] }).compileComponents();
    const fixture: ComponentFixture<EnrTabsComponent> = TestBed.createComponent(EnrTabsComponent);
    const selectionChange = vi.fn();
    fixture.componentInstance.selectionChange.subscribe(selectionChange);
    fixture.componentRef.setInput('items', TABS);
    fixture.componentRef.setInput('gradient', false);
    fixture.detectChanges();

    fixture.componentInstance.selectIndex(1);
    expect(fixture.componentInstance.selectedId()).toBe('guests');
    expect(selectionChange).toHaveBeenCalledWith('guests');
    expect(
      fixture.nativeElement
        .querySelector('mat-tab-group')
        ?.classList.contains('enr-tabs--gradient'),
    ).toBe(false);
  });
});
