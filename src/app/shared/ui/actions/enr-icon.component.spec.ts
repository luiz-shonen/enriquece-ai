import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ENR_ICON_MAP, EnrIconComponent } from './enr-icon.component';

@Component({
  imports: [EnrIconComponent],
  template: '<enr-icon name="check_circle" size="lg" />',
})
class IconHostComponent {}

describe('EnrIconComponent', () => {
  it('renders the documented semantic Material icon through its tokenized decorative contract', async () => {
    await TestBed.configureTestingModule({ imports: [IconHostComponent] }).compileComponents();
    const fixture: ComponentFixture<IconHostComponent> = TestBed.createComponent(IconHostComponent);
    fixture.detectChanges();

    const icon = fixture.nativeElement.querySelector('mat-icon') as HTMLElement;
    expect(icon.textContent?.trim()).toBe(ENR_ICON_MAP.check_circle);
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.classList.contains('enr-icon--lg')).toBe(true);
    expect(icon.style.getPropertyValue('--enr-icon-size')).toBe('var(--enr-icon-size-lg)');
    expect(icon.style.getPropertyValue('--enr-icon-color')).toBe('var(--enr-on-surface-variant)');
  });
});
