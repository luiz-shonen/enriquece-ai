import { ChangeDetectionStrategy, Component, ViewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { EnrStepComponent } from './enr-step.component';
import { EnrStepperComponent } from './enr-stepper.component';

@Component({
  selector: 'enr-stepper-host',
  standalone: true,
  imports: [EnrStepComponent, EnrStepperComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<enr-stepper #stepper
    ><enr-step label="Informações">Dados básicos</enr-step
    ><enr-step label="Convidados"
      ><button type="button">Ajuda</button><input aria-label="Nome do convidado" /></enr-step
  ></enr-stepper>`,
})
class EnrStepperHostComponent {
  @ViewChild('stepper', { static: true }) public readonly stepper!: EnrStepperComponent;
}

describe('EnrStepperComponent', () => {
  it('projects closed steps and exposes selected index', async () => {
    await TestBed.configureTestingModule({
      imports: [EnrStepperHostComponent],
    }).compileComponents();
    const fixture: ComponentFixture<EnrStepperHostComponent> =
      TestBed.createComponent(EnrStepperHostComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Informações');
    expect(fixture.nativeElement.textContent).toContain('Convidados');
    fixture.componentInstance.stepper.selectedIndex.set(1);
    expect(fixture.componentInstance.stepper.selectedIndex()).toBe(1);
  });

  it('on a step change, takes the page back up and focuses the first field of the new step', async () => {
    await TestBed.configureTestingModule({
      imports: [EnrStepperHostComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(EnrStepperHostComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement.querySelector('enr-stepper');
    const scrolls: ScrollIntoViewOptions[] = [];
    host.scrollIntoView = (options?: boolean | ScrollIntoViewOptions) =>
      scrolls.push(options as ScrollIntoViewOptions);

    fixture.componentInstance.stepper.next();
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(scrolls).toEqual([{ behavior: 'smooth', block: 'start' }]);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Nome do convidado');
  });
});
