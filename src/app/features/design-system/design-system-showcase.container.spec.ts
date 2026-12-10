import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import {
  DesignSystemShowcaseContainer,
  SHOWCASE_SECTIONS,
} from './design-system-showcase.container';
import { FeedbackService, EnrDialogService } from '../../shared/ui';

describe('DesignSystemShowcaseContainer', () => {
  let component: DesignSystemShowcaseContainer;
  let fixture: ComponentFixture<DesignSystemShowcaseContainer>;
  let feedbackService: { success: ReturnType<typeof vi.fn>; info: ReturnType<typeof vi.fn> };
  let dialogService: { confirm: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    feedbackService = { success: vi.fn(), info: vi.fn() };
    dialogService = { confirm: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [DesignSystemShowcaseContainer],
      providers: [
        provideNoopAnimations(),
        { provide: FeedbackService, useValue: feedbackService },
        { provide: EnrDialogService, useValue: dialogService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DesignSystemShowcaseContainer);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    document.documentElement.classList.remove(
      'theme-junina',
      'theme-natal',
      'theme-pascoa',
      'theme-ano-novo',
    );
  });

  it('renders every new catalog family through its closed Enr component API', () => {
    const root = fixture.nativeElement as HTMLElement;

    for (const selector of [
      'enr-button',
      'enr-icon-button',
      'enr-chip',
      'enr-text-field',
      'enr-textarea-field',
      'enr-select-field',
      'enr-autocomplete-field',
      'enr-date-field',
      'enr-time-field',
      'enr-toggle',
      'enr-checkbox',
      'enr-radio-group',
      'enr-tabs',
      'enr-stepper',
      'enr-menu',
      'enr-navigation-list',
      'enr-progress',
      'enr-metric-card',
      'enr-data-table',
      'enr-badge',
    ]) {
      expect(root.querySelector(selector)).toBeTruthy();
    }
  });

  it('uses closed date and time field components instead of local field recipes', () => {
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('enr-date-field')).toBeTruthy();
    expect(root.querySelector('enr-time-field')).toBeTruthy();
  });

  it('documents the select threshold and demonstrates autocomplete with more than three options', () => {
    const inputs = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      'section#inputs',
    );
    const autocomplete = inputs?.querySelector('enr-autocomplete-field');

    expect(inputs?.textContent).toContain(
      'Até três opções, use Select. A partir de quatro, use Autocomplete.',
    );
    expect(autocomplete).toBeTruthy();
    expect(component.eventCategoryOptions).toHaveLength(5);
    expect(inputs?.querySelector('app-design-system-code-example')?.textContent).toContain(
      'enr-autocomplete-field',
    );
  });

  it('documents every new public component family with a collapsed recommended usage example', () => {
    const root = fixture.nativeElement as HTMLElement;
    const examples = Array.from(root.querySelectorAll('app-design-system-code-example'));

    expect(examples.length).toBeGreaterThanOrEqual(11);
    expect(examples.every((example) => example.textContent?.includes('Uso recomendado'))).toBe(
      true,
    );
    expect(
      root.querySelector('section#data-display app-design-system-code-example')?.textContent,
    ).toContain('enr-data-table');
  });

  it('gives every showcase section a stable element id', () => {
    const root = fixture.nativeElement as HTMLElement;

    for (const section of SHOWCASE_SECTIONS) {
      expect(root.querySelector(`section#${section.id}`)).toBeTruthy();
    }
  });

  it('documents the approved typography roles, scale, and Material icon source', () => {
    const root = fixture.nativeElement as HTMLElement;
    const typography = root.querySelector<HTMLElement>('section#typography');
    const iconography = root.querySelector<HTMLElement>('section#iconography');

    expect(typography).toBeTruthy();
    expect(typography?.textContent).toContain('Plus Jakarta Sans');
    expect(typography?.textContent).toContain('Fredoka');
    expect(typography?.querySelector('app-design-system-code-example')).toBeTruthy();
    expect(iconography?.textContent).toContain('Material Icons');
    expect(iconography?.querySelector('enr-icon')).toBeTruthy();
  });

  it('separates brand and foundation documentation into anchored code-backed sections', () => {
    const root = fixture.nativeElement as HTMLElement;

    for (const id of ['colors', 'iconography', 'tokens', 'spacing', 'foundations']) {
      const section = root.querySelector<HTMLElement>(`section#${id}`);
      expect(section).toBeTruthy();
      expect(section?.querySelector('app-design-system-code-example')).toBeTruthy();
    }
  });

  it('renders all 8 spacing scale tokens and border radius preview cards in the spacing section', () => {
    const root = fixture.nativeElement as HTMLElement;
    const spacingSection = root.querySelector<HTMLElement>('section#spacing');
    expect(spacingSection).toBeTruthy();

    const spacingTokens = [
      '--enr-space-2xs',
      '--enr-space-xs',
      '--enr-space-sm',
      '--enr-space-md',
      '--enr-space-lg',
      '--enr-space-xl',
      '--enr-space-2xl',
      '--enr-space-3xl',
    ];

    for (const token of spacingTokens) {
      expect(spacingSection?.textContent).toContain(token);
    }

    const radiusCards = spacingSection?.querySelectorAll('.enr-ds-radius-card');
    expect(radiusCards?.length).toBe(6);
    expect(spacingSection?.textContent).toContain('--enr-radius-xs');
    expect(spacingSection?.textContent).toContain('--enr-radius-sm');
    expect(spacingSection?.textContent).toContain('--enr-radius-md');
    expect(spacingSection?.textContent).toContain('--enr-radius-lg');
    expect(spacingSection?.textContent).toContain('--enr-radius-xl');
    expect(spacingSection?.textContent).toContain('--enr-radius-full');

    const shadowCards = spacingSection?.querySelectorAll('.enr-ds-shadow-card');
    expect(shadowCards?.length).toBe(4);
    expect(spacingSection?.textContent).toContain('--enr-shadow-xs');
    expect(spacingSection?.textContent).toContain('--enr-shadow-sm');
    expect(spacingSection?.textContent).toContain('--enr-shadow-md');
    expect(spacingSection?.textContent).toContain('--enr-shadow-lg');
  });

  it('uses the feedback and dialog services only for local component demonstrations', () => {
    component.showSuccessExample();
    component.showInfoExample();
    component.openDialogExample();

    expect(feedbackService.success).toHaveBeenCalledWith('Tema aplicado à prévia com sucesso.');
    expect(feedbackService.info).toHaveBeenCalledWith(
      'A prévia usa os tokens --enr-* compartilhados.',
    );
    expect(dialogService.confirm).toHaveBeenCalledWith({
      title: 'Publicar tema',
      message: 'Confirme a publicação do tema para a prévia.',
      confirmLabel: 'Publicar',
      cancelLabel: 'Agora não',
    });
  });
});
