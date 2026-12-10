import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { EnrLogoComponent } from './enr-logo.component';

describe('EnrLogoComponent', () => {
  it('draws the growing bars, the coin and the wordmark, animated by default', async () => {
    await TestBed.configureTestingModule({ imports: [EnrLogoComponent] }).compileComponents();
    const fixture = TestBed.createComponent(EnrLogoComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelectorAll('.enr-logo__bar')).toHaveLength(3);
    expect(element.querySelector('.enr-logo__coin')).toBeTruthy();
    expect(element.textContent).toContain('Enriquece aí');
    expect(element.querySelector('.enr-logo--still')).toBeNull();
  });

  it('can be kept still', async () => {
    await TestBed.configureTestingModule({ imports: [EnrLogoComponent] }).compileComponents();
    const fixture = TestBed.createComponent(EnrLogoComponent);
    fixture.componentRef.setInput('animated', false);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.enr-logo--still')).toBeTruthy();
  });
});
