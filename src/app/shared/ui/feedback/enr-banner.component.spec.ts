import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { EnrBannerComponent } from './enr-banner.component';

describe('EnrBannerComponent', () => {
  it('renders the supplied message as an alert with the requested semantic variant', async () => {
    await TestBed.configureTestingModule({ imports: [EnrBannerComponent] }).compileComponents();
    const fixture: ComponentFixture<EnrBannerComponent> =
      TestBed.createComponent(EnrBannerComponent);
    fixture.componentRef.setInput('variant', 'error');
    fixture.componentRef.setInput('message', 'Sua conexão foi interrompida.');
    fixture.detectChanges();

    const banner = fixture.nativeElement.querySelector('[data-testid="enr-banner"]') as HTMLElement;

    expect(banner.getAttribute('role')).toBe('alert');
    expect(banner.classList.contains('enr-banner--error')).toBe(true);
    expect(banner.textContent).toContain('Sua conexão foi interrompida.');
  });

  it('renders an optional shared icon inline with the message', async () => {
    await TestBed.configureTestingModule({ imports: [EnrBannerComponent] }).compileComponents();
    const fixture = TestBed.createComponent(EnrBannerComponent);
    fixture.componentRef.setInput('message', 'Modo colaborador');
    fixture.componentRef.setInput('icon', 'info');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('enr-icon')).toBeTruthy();
  });
});
