import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { EnrCardHeaderComponent } from './enr-card-header.component';

describe('EnrCardHeaderComponent', () => {
  let fixture: ComponentFixture<EnrCardHeaderComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(EnrCardHeaderComponent);
    fixture.componentRef.setInput('heading', 'Rachadinha via Pix');
    fixture.detectChanges();
  });

  it('renders the heading as a level-two heading', () => {
    const heading = fixture.nativeElement.querySelector('h2') as HTMLElement;
    expect(heading.textContent?.trim()).toBe('Rachadinha via Pix');
  });

  it('renders the subheading only when provided', () => {
    expect(fixture.nativeElement.querySelector('p')).toBeNull();
    fixture.componentRef.setInput('subheading', 'Contribua com o evento!');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('p')?.textContent).toContain('Contribua');
  });
});
