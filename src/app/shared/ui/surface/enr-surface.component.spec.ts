import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { EnrSurfaceComponent } from './enr-surface.component';

describe('EnrSurfaceComponent', () => {
  it('renders one token-driven glass surface ring for the requested variant', async () => {
    await TestBed.configureTestingModule({ imports: [EnrSurfaceComponent] }).compileComponents();
    const fixture: ComponentFixture<EnrSurfaceComponent> =
      TestBed.createComponent(EnrSurfaceComponent);
    fixture.componentRef.setInput('variant', 'panel');
    fixture.detectChanges();

    const surface = fixture.nativeElement.querySelector('section');
    expect(surface.classList.contains('enr-surface--panel')).toBe(true);
    expect(surface.getAttribute('data-testid')).toBe('enr-surface');
  });

  it('offers an opt-in atmospheric treatment with configurable orb colors', async () => {
    await TestBed.configureTestingModule({ imports: [EnrSurfaceComponent] }).compileComponents();
    const fixture: ComponentFixture<EnrSurfaceComponent> =
      TestBed.createComponent(EnrSurfaceComponent);
    fixture.componentRef.setInput('atmosphere', true);
    fixture.componentRef.setInput('atmospherePrimary', '#ff6b5b');
    fixture.detectChanges();

    const surface = fixture.nativeElement.querySelector('section') as HTMLElement;

    expect(surface.classList.contains('enr-surface--atmosphere')).toBe(true);
    expect(surface.style.getPropertyValue('--enr-surface-orb-primary')).toBe('#ff6b5b');
  });
});
