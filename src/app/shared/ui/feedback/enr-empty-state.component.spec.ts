import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { EnrIconName } from '../actions/enr-icon.component';
import { EnrEmptyStateComponent } from './enr-empty-state.component';

@Component({
  imports: [EnrEmptyStateComponent],
  template: `
    <enr-empty-state id="default-empty" title="Nenhum item cadastrado" />

    <enr-empty-state
      id="full-empty"
      title="Nenhum evento encontrado"
      description="Crie seu primeiro evento para começar a organizar suas festas."
      icon="event"
    >
      <button enrEmptyStateAction id="cta-btn">Criar Evento</button>
    </enr-empty-state>

    <enr-empty-state
      id="dynamic-empty"
      [title]="dynamicTitle()"
      [description]="dynamicDesc()"
      [icon]="dynamicIcon()"
    />
  `,
})
class EmptyStateTestHostComponent {
  public dynamicTitle = signal<string>('Dynamic Title');
  public dynamicDesc = signal<string | undefined>('Initial Description');
  public dynamicIcon = signal<EnrIconName>('search');
}

describe('EnrEmptyStateComponent', () => {
  let fixture: ComponentFixture<EmptyStateTestHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmptyStateTestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(EmptyStateTestHostComponent);
    fixture.detectChanges();
  });

  it('renders default info icon, title, and glass surface card', () => {
    const el = fixture.nativeElement.querySelector('#default-empty') as HTMLElement;
    const surface = el.querySelector('enr-surface .enr-surface') as HTMLElement;
    const article = el.querySelector('article.enr-empty-state') as HTMLElement;
    expect(article).toBeTruthy();
    expect(surface.classList.contains('enr-surface')).toBe(true);
    expect(surface.classList.contains('enr-surface--card')).toBe(true);

    const titleEl = el.querySelector('h3.enr-empty-state__title') as HTMLElement;
    expect(titleEl.textContent?.trim()).toBe('Nenhum item cadastrado');

    const iconEl = el.querySelector('enr-icon');
    expect(iconEl).toBeTruthy();
    expect(el.querySelector('.enr-empty-state__description')).toBeNull();
  });

  it('renders full empty state with custom icon, description, and projected CTA action', () => {
    const el = fixture.nativeElement.querySelector('#full-empty') as HTMLElement;

    const titleEl = el.querySelector('h3.enr-empty-state__title') as HTMLElement;
    expect(titleEl.textContent?.trim()).toBe('Nenhum evento encontrado');

    const descEl = el.querySelector('.enr-empty-state__description') as HTMLElement;
    expect(descEl.textContent?.trim()).toBe(
      'Crie seu primeiro evento para começar a organizar suas festas.',
    );

    const ctaBtn = el.querySelector('.enr-empty-state__action #cta-btn') as HTMLElement;
    expect(ctaBtn).toBeTruthy();
    expect(ctaBtn.textContent?.trim()).toBe('Criar Evento');
  });

  it('updates dynamically when signal inputs change', () => {
    const host = fixture.componentInstance;
    const el = fixture.nativeElement.querySelector('#dynamic-empty') as HTMLElement;

    const titleEl = el.querySelector('h3.enr-empty-state__title') as HTMLElement;
    expect(titleEl.textContent?.trim()).toBe('Dynamic Title');

    host.dynamicTitle.set('Busca sem resultados');
    host.dynamicDesc.set(undefined);
    host.dynamicIcon.set('error');
    fixture.detectChanges();

    expect(titleEl.textContent?.trim()).toBe('Busca sem resultados');
    expect(el.querySelector('.enr-empty-state__description')).toBeNull();
  });
});
