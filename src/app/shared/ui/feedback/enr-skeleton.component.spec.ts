import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { EnrSkeletonComponent } from './enr-skeleton.component';

describe('EnrSkeletonComponent', () => {
  let fixture: ComponentFixture<EnrSkeletonComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(EnrSkeletonComponent);
    fixture.detectChanges();
  });

  it('is hidden from assistive technology', () => {
    expect(fixture.nativeElement.getAttribute('aria-hidden')).toBe('true');
  });

  it('switches to a circular placeholder', () => {
    fixture.componentRef.setInput('shape', 'circle');
    fixture.detectChanges();
    expect(fixture.nativeElement.classList.contains('enr-skeleton--circle')).toBe(true);
  });
});
