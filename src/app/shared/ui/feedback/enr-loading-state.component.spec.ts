import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { EnrLoadingStateComponent } from './enr-loading-state.component';

describe('EnrLoadingStateComponent', () => {
  let fixture: ComponentFixture<EnrLoadingStateComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(EnrLoadingStateComponent);
    fixture.componentRef.setInput('label', 'Carregando eventos...');
    fixture.detectChanges();
  });

  it('announces the loading message as a polite status region', () => {
    const status = fixture.nativeElement.querySelector('[role="status"]') as HTMLElement;
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toContain('Carregando eventos...');
  });

  it('labels the spinner with the same message', () => {
    const spinner = fixture.nativeElement.querySelector('mat-spinner') as HTMLElement;
    expect(spinner.getAttribute('aria-label')).toBe('Carregando eventos...');
  });
});
