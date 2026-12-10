import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { EnrIconName } from '../actions/enr-icon.component';
import { EnrPageHeaderComponent } from './enr-page-header.component';

@Component({
  imports: [EnrPageHeaderComponent],
  template: `
    <enr-page-header id="minimal-header" title="Minimal Title" />

    <enr-page-header
      id="full-header"
      title="Full Featured Title"
      subtitle="This is a descriptive subtitle"
      icon="event"
      [gradient]="true"
    >
      <button enrPageHeaderActions id="action-btn">Criar Evento</button>
    </enr-page-header>

    <enr-page-header
      id="dynamic-header"
      [title]="dynamicTitle()"
      [subtitle]="dynamicSubtitle()"
      [icon]="dynamicIcon()"
      [gradient]="dynamicGradient()"
    />
  `,
})
class PageHeaderTestHostComponent {
  public dynamicTitle = signal<string>('Dynamic Title');
  public dynamicSubtitle = signal<string | undefined>('Initial Subtitle');
  public dynamicIcon = signal<EnrIconName | undefined>('palette');
  public dynamicGradient = signal<boolean>(false);
}

describe('EnrPageHeaderComponent', () => {
  let fixture: ComponentFixture<PageHeaderTestHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PageHeaderTestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PageHeaderTestHostComponent);
    fixture.detectChanges();
  });

  it('renders minimal title in an h1 element', () => {
    const header = fixture.nativeElement.querySelector('#minimal-header') as HTMLElement;
    const titleEl = header.querySelector('h1.enr-page-header__title') as HTMLElement;
    expect(titleEl).toBeTruthy();
    expect(titleEl.textContent?.trim()).toBe('Minimal Title');
    expect(titleEl.classList.contains('enr-gradient-text')).toBe(false);

    const subtitleEl = header.querySelector('.enr-page-header__subtitle');
    expect(subtitleEl).toBeNull();

    const iconEl = header.querySelector('enr-icon');
    expect(iconEl).toBeNull();
  });

  it('keeps no native title, so its buttons do not show the heading as a tooltip', () => {
    const headers = fixture.nativeElement.querySelectorAll('enr-page-header');
    headers.forEach((header: HTMLElement) => expect(header.hasAttribute('title')).toBe(false));
  });

  it('renders full header with title, subtitle, icon, gradient, and projected actions', () => {
    const header = fixture.nativeElement.querySelector('#full-header') as HTMLElement;

    const titleEl = header.querySelector('h1.enr-page-header__title') as HTMLElement;
    expect(titleEl.textContent?.trim()).toBe('Full Featured Title');
    expect(titleEl.classList.contains('enr-gradient-text')).toBe(true);

    const subtitleEl = header.querySelector('.enr-page-header__subtitle') as HTMLElement;
    expect(subtitleEl).toBeTruthy();
    expect(subtitleEl.textContent?.trim()).toBe('This is a descriptive subtitle');

    const iconEl = header.querySelector('.enr-page-header__icon-wrap enr-icon');
    expect(iconEl).toBeTruthy();

    const actionBtn = header.querySelector('.enr-page-header__actions #action-btn') as HTMLElement;
    expect(actionBtn).toBeTruthy();
    expect(actionBtn.textContent?.trim()).toBe('Criar Evento');
  });

  it('updates dynamically when signal inputs change', () => {
    const host = fixture.componentInstance;
    const header = fixture.nativeElement.querySelector('#dynamic-header') as HTMLElement;

    let titleEl = header.querySelector('h1.enr-page-header__title') as HTMLElement;
    expect(titleEl.textContent?.trim()).toBe('Dynamic Title');
    expect(titleEl.classList.contains('enr-gradient-text')).toBe(false);

    host.dynamicTitle.set('Updated Title');
    host.dynamicGradient.set(true);
    host.dynamicSubtitle.set(undefined);
    host.dynamicIcon.set(undefined);
    fixture.detectChanges();

    titleEl = header.querySelector('h1.enr-page-header__title') as HTMLElement;
    expect(titleEl.textContent?.trim()).toBe('Updated Title');
    expect(titleEl.classList.contains('enr-gradient-text')).toBe(true);
    expect(header.querySelector('.enr-page-header__subtitle')).toBeNull();
    expect(header.querySelector('enr-icon')).toBeNull();
  });
});
