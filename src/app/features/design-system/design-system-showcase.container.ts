import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import {
  EnrAvatarComponent,
  EnrBottomSheetComponent,
  EnrDateBadgeComponent,
  EnrFilterBarComponent,
  EnrInsightCardComponent,
  EnrQuantityStepperComponent,
  EnrSplitProgressComponent,
  type EnrFilterOption,
  type EnrSplitSegment,
  EnrBannerComponent,
  EnrBadgeComponent,
  EnrAutocompleteFieldComponent,
  EnrButtonComponent,
  EnrCheckboxComponent,
  EnrChipComponent,
  EnrDateFieldComponent,
  EnrDataTableComponent,
  EnrDialogService,
  EnrEmptyStateComponent,
  EnrIconButtonComponent,
  EnrMenuComponent,
  EnrMetricCardComponent,
  EnrNavigationListComponent,
  EnrPageHeaderComponent,
  EnrProgressComponent,
  EnrRadioGroupComponent,
  EnrSelectFieldComponent,
  EnrStepComponent,
  EnrStepperComponent,
  EnrSurfaceComponent,
  EnrTabsComponent,
  EnrTextFieldComponent,
  EnrTimeFieldComponent,
  EnrTextareaFieldComponent,
  EnrToggleComponent,
  type EnrMenuAction,
  type EnrDataColumn,
  type EnrNavigationItem,
  type EnrRadioOption,
  type EnrSelectOption,
  type EnrTimeOption,
  type EnrTabItem,
  FeedbackService,
} from '../../shared/ui';
import {
  DESIGN_SYSTEM_SECTIONS,
  type DesignSystemNavigationItem,
} from '../../core/models/design-system-navigation.model';
import { DesignSystemCodeExampleComponent } from './design-system-code-example.component';
import { DesignSystemFoundationsComponent } from './design-system-foundations.component';

export type ShowcaseSection = DesignSystemNavigationItem;

export const SHOWCASE_SECTIONS: readonly ShowcaseSection[] = DESIGN_SYSTEM_SECTIONS;

interface ShowcaseEventRow {
  readonly event: string;
  readonly status: string;
}

@Component({
  selector: 'app-design-system-showcase',
  standalone: true,
  imports: [
    EnrAvatarComponent,
    EnrBottomSheetComponent,
    EnrDateBadgeComponent,
    EnrFilterBarComponent,
    EnrInsightCardComponent,
    EnrQuantityStepperComponent,
    EnrSplitProgressComponent,
    EnrBannerComponent,
    EnrBadgeComponent,
    EnrAutocompleteFieldComponent,
    EnrButtonComponent,
    EnrCheckboxComponent,
    EnrChipComponent,
    EnrDateFieldComponent,
    EnrDataTableComponent,
    EnrEmptyStateComponent,
    EnrIconButtonComponent,
    EnrMenuComponent,
    EnrMetricCardComponent,
    EnrNavigationListComponent,
    EnrPageHeaderComponent,
    EnrProgressComponent,
    EnrRadioGroupComponent,
    EnrSelectFieldComponent,
    EnrStepComponent,
    EnrStepperComponent,
    EnrSurfaceComponent,
    EnrTabsComponent,
    EnrTextFieldComponent,
    EnrTimeFieldComponent,
    EnrTextareaFieldComponent,
    EnrToggleComponent,
    DesignSystemCodeExampleComponent,
    DesignSystemFoundationsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './design-system-showcase.container.html',
  styleUrl: './design-system-showcase.container.scss',
})
export class DesignSystemShowcaseContainer {
  private readonly feedbackService = inject(FeedbackService);
  private readonly dialogService = inject(EnrDialogService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly filterOptions: readonly EnrFilterOption[] = [
    { id: 'all', label: 'Todos' },
    { id: 'pending', label: 'Pendentes', count: 1, attention: true },
    { id: 'confirmed', label: 'Confirmados' },
  ];
  protected readonly selectedFilters = signal<readonly string[]>(['all']);
  protected readonly splitSegments: readonly EnrSplitSegment[] = [
    { label: 'Ana', value: 4 },
    { label: 'Marta', value: 2 },
  ];
  protected readonly sheetOpen = signal(false);
  protected readonly sheetQuantity = signal(1);
  public readonly eventDate = signal<Date | null>(new Date(2026, 5, 24));
  public readonly eventTitle = signal('Ceia de Natal');
  public readonly eventFormat = signal<string | null>('presencial');
  public readonly eventCategory = signal<string | null>('celebrativo');
  public readonly welcomeMessage = signal('Celebre com quem torna a vida mais bonita.');
  public readonly eventTime = signal('19:30');
  public readonly timeOptions: readonly EnrTimeOption[] = [
    { label: 'Abertura, 19h', value: '19:00' },
    { label: 'Início, 19h30', value: '19:30' },
    { label: 'Encerramento, 22h', value: '22:00' },
  ];
  public readonly attendanceChannel = signal<'email' | 'whatsapp'>('email');
  public readonly notificationsEnabled = signal<boolean>(true);
  public readonly reminderEnabled = signal<boolean>(true);
  public readonly emailResponsesEnabled = signal<boolean>(true);
  public readonly companionAllowed = signal<boolean>(false);
  public readonly notifications = signal<number>(3);
  public readonly selectedTab = signal<string | null>('summary');
  public readonly activeNavigationItem = signal<string | null>('guests');
  public readonly stepperOrientation = signal<'horizontal' | 'vertical'>('horizontal');
  public readonly formatOptions: readonly EnrSelectOption[] = [
    { value: 'presencial', label: 'Presencial' },
    { value: 'hibrido', label: 'Híbrido' },
    { value: 'online', label: 'Online' },
  ];
  public readonly eventCategoryOptions: readonly EnrSelectOption[] = [
    { value: 'celebrativo', label: 'Celebrativo' },
    { value: 'familia', label: 'Família' },
    { value: 'comunidade', label: 'Comunidade' },
    { value: 'corporativo', label: 'Corporativo' },
    { value: 'beneficente', label: 'Beneficente' },
  ];
  public readonly channelOptions: readonly EnrRadioOption[] = [
    { value: 'email', label: 'E-mail' },
    { value: 'whatsapp', label: 'WhatsApp' },
  ];
  public readonly tabItems: readonly EnrTabItem[] = [
    { id: 'summary', label: 'Resumo', content: 'Uma visão geral do convite e da confirmação.' },
    {
      id: 'guests',
      label: 'Convidados',
      content: '42 convidados confirmados para esta celebração.',
    },
    { id: 'details', label: 'Detalhes', content: 'Detalhes de data, local e canais de presença.' },
  ];
  public readonly navigationItems: readonly EnrNavigationItem[] = [
    { id: 'guests', label: 'Convidados confirmados · 42' },
    { id: 'messages', label: 'Mensagens pendentes · 3' },
  ];
  public readonly menuActions: readonly EnrMenuAction[] = [
    { id: 'duplicate', label: 'Duplicar evento' },
    { id: 'archive', label: 'Arquivar rascunho' },
  ];
  public readonly eventRows: readonly ShowcaseEventRow[] = [
    { event: 'Arraiá no jardim', status: 'Publicado' },
    { event: 'Ceia de Natal', status: 'Rascunho' },
  ];
  public readonly eventColumns: readonly EnrDataColumn<ShowcaseEventRow>[] = [
    { id: 'event', label: 'Evento', value: (row) => row.event },
    { id: 'status', label: 'Status', value: (row) => row.status },
  ];
  public readonly componentExamples = {
    invitationPreview: `import { EnrSurfaceComponent } from '@shared/ui';

<enr-surface variant="hero" [atmosphere]="true">
  <!-- Componha o cabeçalho, metadados e ações do convite -->
</enr-surface>`,
    tokens: `:root {
  --enr-primary: #ff6b5b;
  --enr-secondary: #ffb648;
  --enr-gradient-border: linear-gradient(135deg, var(--enr-primary), var(--enr-secondary));
}`,
    spacing: `/* Margens, espaçamento interno e gaps de grid/flex */
.minha-secao {
  padding: var(--enr-space-lg);
  gap: var(--enr-space-md);
  border-radius: var(--enr-radius-md);
}

.grade-itens {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: var(--enr-space-md);
  margin-bottom: var(--enr-space-xl);
}`,
    colors: `:root {
  --enr-primary: #7950f2;
  --enr-secondary: #1c9bef;
  --enr-tertiary: #2f9e44;
  --enr-success: #2f9e44;
  --enr-error: #c92a2a;
}`,
    iconography: `import { EnrIconComponent } from '@shared/ui';

<enr-icon name="event" size="md" />
<enr-icon name="schedule" size="sm" />

<!-- Use apenas nomes do mapa tipado do EnrIcon. -->`,
    foundations: `:root {
  --enr-space-sm: 0.5rem;
  --enr-space-md: 1rem;
  --enr-space-lg: 1.5rem;
  --enr-radius-md: 1rem;
  --enr-glass-blur: 24px;
  --enr-glass-shadow: 0 16px 48px rgb(36 28 49 / 0.16);
}`,
    typography: `:root {
  --enr-font-body: 'Plus Jakarta Sans', sans-serif;
  --enr-font-display: 'Fredoka', 'Plus Jakarta Sans', sans-serif;
  --enr-font-mono: 'JetBrains Mono', monospace;
  --enr-font-size-display: clamp(2.25rem, 5vw, 4.5rem);
  --enr-font-size-md: 1rem;
  --enr-line-height-relaxed: 1.6;
}

/* Títulos editoriais no catálogo e em chamadas de produto. */
.enr-page-header__title {
  font-family: var(--enr-font-display);
  font-size: var(--enr-font-size-display);
  line-height: var(--enr-line-height-display);
}

/* Estilos compostos para o atalho font (título de card, corpo, rótulo). */
.enr-card-header__heading {
  font: var(--enr-text-title);
}

/* Código e tokens. */
code { font-family: var(--enr-font-mono); }`,
    actions: `import { EnrButtonComponent, EnrIconButtonComponent, EnrChipComponent } from '@shared/ui';

<enr-button label="Salvar" icon="check" variant="primary" [gradient]="true" />
<enr-button label="Voltar" icon="arrow_back" variant="secondary" />
<enr-icon-button ariaLabel="Adicionar evento" icon="add" variant="primary" [gradient]="true" />
<enr-icon-button ariaLabel="Compartilhar" icon="share" variant="primary" [gradient]="false" />
<enr-icon-button ariaLabel="Remover" icon="delete" variant="danger" [gradient]="false" />
<enr-chip label="Celebrativo" variant="accent" [selected]="true" />`,
    fields: `import { EnrAutocompleteFieldComponent, EnrDateFieldComponent, EnrSelectFieldComponent, EnrTextFieldComponent, EnrTimeFieldComponent } from '@shared/ui';

<enr-text-field label="Título" [(value)]="title" />
<!-- Use select para até três opções. -->
<enr-select-field label="Formato" [options]="formatOptions" [(value)]="format" />
<!-- Use autocomplete a partir de quatro opções. -->
<enr-autocomplete-field label="Categoria" [options]="categoryOptions" [(value)]="category" />
<enr-date-field label="Data" [(value)]="date" />
<enr-time-field label="Horário" [(value)]="time" [minuteStep]="5" [quickOptions]="timeOptions" min="08:00" max="22:00" />`,
    selection: `import { EnrToggleComponent, EnrCheckboxComponent, EnrRadioGroupComponent } from '@shared/ui';

<enr-toggle label="Enviar lembrete" [(checked)]="reminder" />
<!-- Checkbox é reservado para escolhas independentes e múltiplas. -->
<enr-checkbox label="Permitir acompanhante" [(checked)]="companion" />
<enr-radio-group label="Canal" [options]="channels" [(value)]="channel" />`,
    navigation: `import { EnrTabsComponent, EnrNavigationListComponent, EnrMenuComponent } from '@shared/ui';

<enr-tabs [items]="tabs" [(selectedId)]="activeTab" [gradient]="true" />
<enr-navigation-list [items]="items" (selected)="navigate($event)" />
<enr-menu triggerLabel="Mais ações" [actions]="actions" (actionSelected)="act($event)" />`,
    stepper: `import { EnrStepComponent, EnrStepperComponent } from '@shared/ui';

<enr-stepper [orientation]="orientation()">
  <enr-step label="Informações">...</enr-step>
  <enr-step label="Convidados">...</enr-step>
</enr-stepper>`,
    pageLayout: `import { EnrPageHeaderComponent, EnrPageLayoutComponent } from '@shared/ui';

<enr-page-layout maxWidth="wide">
  <enr-page-header title="Meus eventos" icon="event" [gradient]="true" />
</enr-page-layout>`,
    surface: `import { EnrSurfaceComponent } from '@shared/ui';

<enr-surface variant="card">
  <h3>Lista de convidados</h3>
  <p>Use variantes para superfícies, não CSS local.</p>
</enr-surface>`,
    feedback: `import { EnrBannerComponent, FeedbackService } from '@shared/ui';

<enr-banner variant="info" message="Convites enviados." />

// Para feedback transitório:
this.feedbackService.success('Evento salvo com sucesso.');`,
    emptyState: `import { EnrEmptyStateComponent } from '@shared/ui';

<enr-empty-state
  icon="event"
  title="Nenhum evento por aqui"
  description="Crie o primeiro evento para começar."
/>`,
    metrics: `import { EnrBadgeComponent, EnrDataTableComponent, EnrMetricCardComponent, EnrProgressComponent } from '@shared/ui';

<enr-metric-card label="Confirmações" value="42" trend="18% nesta semana" [atmosphere]="true" />
<enr-progress [value]="67" ariaLabel="67% dos itens concluídos" [gradient]="true" />
<enr-badge label="Novo" variant="success" />
<enr-data-table [rows]="events" [columns]="eventColumns" ariaLabel="Eventos recentes" />`,
    overlays: `import { EnrDialogService, FeedbackService } from '@shared/ui';

this.feedbackService.success('Evento salvo com sucesso.');
this.dialogService.confirm({
  title: 'Publicar tema',
  message: 'Confirme a publicação do tema.',
});`,
  } as const;

  public constructor() {
    afterNextRender(() => {
      if (!window.matchMedia) {
        return;
      }

      const mobileQuery = window.matchMedia('(max-width: 599px)');
      const updateOrientation = () =>
        this.stepperOrientation.set(mobileQuery.matches ? 'vertical' : 'horizontal');
      updateOrientation();
      mobileQuery.addEventListener('change', updateOrientation);
      this.destroyRef.onDestroy(() => mobileQuery.removeEventListener('change', updateOrientation));
    });
  }

  public scrollToSection(sectionId: string): void {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  public selectNavigationExample(itemId: string): void {
    this.activeNavigationItem.set(itemId);
  }

  public openDialogExample(): void {
    this.dialogService.confirm({
      title: 'Publicar tema',
      message: 'Confirme a publicação do tema para a prévia.',
      confirmLabel: 'Publicar',
      cancelLabel: 'Agora não',
    });
  }

  public showSuccessExample(): void {
    this.feedbackService.success('Tema aplicado à prévia com sucesso.');
  }

  public showInfoExample(): void {
    this.feedbackService.info('A prévia usa os tokens --enr-* compartilhados.');
  }
}
