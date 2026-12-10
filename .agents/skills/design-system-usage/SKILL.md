---
name: design-system-usage
description: Complete catalog and usage guide for all 32 Enr* design system primitives in Enriquece aí, imported from @shared/ui.
---

# Enriquece aí — Design System Component Catalog

This guide documents the complete suite of 32 `Enr*` design system components and services available in `@shared/ui` (`src/app/shared/ui`).

## Core Methodologies

All UI components and features consuming the design system must follow:

- **Test-first** ([workflow](../../../docs/knowledge/decisions/workflow.md)): state the goal and an observable acceptance check, write the test that proves it, then implement; commit with Conventional Commits.
- **`tdd`**: Write unit tests asserting component rendering, accessibility attributes, and user interaction outputs.
- **`bem-css`**: Style custom feature wrappers with BEM SCSS using `--enr-*` custom properties.

---

## 1. Design System Foundations

- **Brand Colors**: `--enr-primary` (#ff4d94), `--enr-secondary` (#ff8c42) and `--enr-tertiary` (#ffc837); always use the tokens, never the hex values.
- **Glassmorphism**: Owned by DS surfaces (`enr-surface`, drawers, dialogs) through `--enr-glass-bg`, `--enr-glass-blur` and the gradient ring; features never write `backdrop-filter`.
- **Strict Encapsulation**: Feature containers and dumb components must never use raw unstyled Material tags when a canonical `Enr*` component exists.

---

## 2. Component Catalog by Category

### Layout Primitives

| Component                | Selector            | Purpose                                     | Key Inputs / Outputs                                                   |
| ------------------------ | ------------------- | ------------------------------------------- | ---------------------------------------------------------------------- |
| `EnrPageLayoutComponent` | `<enr-page-layout>` | Outer responsive page container             | `maxWidth`: `'narrow'` \| `'default'` \| `'wide'` \| `'full'`          |
| `EnrPageHeaderComponent` | `<enr-page-header>` | Page heading with gradient and actions slot | `title`, `subtitle`, `icon`, `gradient`; slot `[enrPageHeaderActions]` |
| `EnrSectionComponent`    | `<enr-section>`     | Content section container                   | `title`, `icon`, `count`                                               |
| `EnrSurfaceComponent`    | `<enr-surface>`     | Glassmorphic surface card                   | `elevation`: `'none'` \| `'low'` \| `'glass'` \| `'elevated'`          |

```html
<enr-page-layout maxWidth="wide">
  <enr-page-header title="Painel" subtitle="Visão geral" [gradient]="true">
    <div enrPageHeaderActions>
      <enr-button label="Novo" icon="add" variant="primary" />
    </div>
  </enr-page-header>
  <enr-section title="Visão Geral" [count]="3">
    <enr-surface>Conteúdo do card</enr-surface>
  </enr-section>
</enr-page-layout>
```

---

### Actions & Triggers

| Component                | Selector            | Purpose                                      | Key Inputs / Outputs                                                   |
| ------------------------ | ------------------- | -------------------------------------------- | ---------------------------------------------------------------------- |
| `EnrButtonComponent`     | `<enr-button>`      | Primary, secondary, danger, and text buttons | `label`, `variant`, `icon`, `disabled`, `loading`, `type`, `(pressed)` |
| `EnrIconButtonComponent` | `<enr-icon-button>` | Accessible circular action button            | `icon`, `ariaLabel`, `variant`, `disabled`, `(pressed)`                |
| `EnrChipComponent`       | `<enr-chip>`        | Selectable filter or tag pill                | `label`, `selected`, `variant`, `(selectedChange)`                     |
| `EnrIconComponent`       | `<enr-icon>`        | Standard SVG icon renderer                   | `name`, `size` (`'sm'` \| `'md'` \| `'lg'`), `color`                   |

```html
<enr-button label="Salvar Alterações" variant="primary" icon="save" (pressed)="onSave()" />
<enr-icon-button icon="delete" ariaLabel="Excluir item" variant="danger" (pressed)="onDelete()" />
<enr-chip label="Confirmados" [selected]="isActive()" (selectedChange)="onToggle($event)" />
<enr-icon name="check_circle" size="md" color="var(--enr-success)" />
```

---

### Form & Input Controls

| Component                       | Selector                   | Purpose                            | Key Inputs / Outputs                                                   |
| ------------------------------- | -------------------------- | ---------------------------------- | ---------------------------------------------------------------------- |
| `EnrTextFieldComponent`         | `<enr-text-field>`         | Single-line input with CVA support | `label`, `type`, `placeholder`, `hint`, `formControlName`, `[(value)]` |
| `EnrTextareaFieldComponent`     | `<enr-textarea-field>`     | Multi-line text input              | `label`, `placeholder`, `rows`, `formControlName`, `[(value)]`         |
| `EnrDateFieldComponent`         | `<enr-date-field>`         | Date picker input with mask        | `label`, `minDate`, `maxDate`, `formControlName`, `[(value)]`          |
| `EnrTimeFieldComponent`         | `<enr-time-field>`         | Time selector input                | `label`, `options`, `formControlName`, `[(value)]`                     |
| `EnrSelectFieldComponent`       | `<enr-select-field>`       | Dropdown select menu               | `label`, `options`: `EnrSelectOption[]`, `formControlName`             |
| `EnrAutocompleteFieldComponent` | `<enr-autocomplete-field>` | Autocomplete search field          | `label`, `suggestions`, `(searchChange)`                               |

```html
<enr-text-field
  label="Nome do Evento"
  placeholder="Ex: Aniversário de 30 anos"
  formControlName="title"
/>
<enr-date-field label="Data" formControlName="date" />
<enr-select-field label="Categoria" [options]="categoryOptions" formControlName="category" />
```

---

### Selection Controls

| Component                | Selector            | Purpose              | Key Inputs / Outputs                               |
| ------------------------ | ------------------- | -------------------- | -------------------------------------------------- |
| `EnrToggleComponent`     | `<enr-toggle>`      | Binary switch toggle | `label`, `checked`, `disabled`, `(toggleChange)`   |
| `EnrCheckboxComponent`   | `<enr-checkbox>`    | Accessible checkbox  | `label`, `checked`, `disabled`, `(checkedChange)`  |
| `EnrRadioGroupComponent` | `<enr-radio-group>` | Radio button group   | `name`, `options`: `EnrRadioOption[]`, `[(value)]` |

---

### Navigation

| Component                    | Selector                | Purpose                       | Key Inputs / Outputs                               |
| ---------------------------- | ----------------------- | ----------------------------- | -------------------------------------------------- |
| `EnrTabsComponent`           | `<enr-tabs>`            | Horizontal tab navigation bar | `items`: `EnrTabItem[]`, `activeId`, `(tabChange)` |
| `EnrStepperComponent`        | `<enr-stepper>`         | Multi-step wizard coordinator | `activeStepIndex`, `linear`, `(stepChange)`        |
| `EnrStepComponent`           | `<enr-step>`            | Individual step in stepper    | `label`, `completed`, `editable`                   |
| `EnrMenuComponent`           | `<enr-menu>`            | Contextual dropdown menu      | `actions`: `EnrMenuAction[]`, `(actionSelected)`   |
| `EnrNavigationListComponent` | `<enr-navigation-list>` | Vertical navigation link list | `items`: `EnrNavigationItem[]`, `(itemSelected)`   |

---

### Data Display

| Component                | Selector            | Purpose                               | Key Inputs / Outputs                                                                                                                                                                                                      |
| ------------------------ | ------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EnrMetricCardComponent` | `<enr-metric-card>` | KPI statistic card                    | `label`, `value`, `description`, `trend`                                                                                                                                                                                  |
| `EnrDataTableComponent`  | `<enr-data-table>`  | Tabular data display with columns     | `columns`: `EnrDataColumn<T>[]`, `data`: `T[]`                                                                                                                                                                            |
| `EnrBadgeComponent`      | `<enr-badge>`       | Status, category and count pill badge | `label`, `variant`: `'default'` \| `'primary'` \| `'secondary'` \| `'success'` \| `'warning'` \| `'danger'` \| `'aniversario'` \| `'casamento'` \| `'festa'` \| `'churrasco'` \| `'happy'` \| `'formatura'` \| `'outros'` |
| `EnrProgressComponent`   | `<enr-progress>`    | Progress indicator                    | `value`, `variant`: `'linear'` \| `'circular'`                                                                                                                                                                            |

```html
<enr-metric-card label="Total de Convidados" value="48" description="32 confirmados" />
<enr-badge variant="success" label="Confirmado" />
```

---

### Feedback & Overlays

| Component / Service         | Type      | Purpose                           | Key API                                                    |
| --------------------------- | --------- | --------------------------------- | ---------------------------------------------------------- |
| `EnrConfirmDialogComponent` | Component | Confirmation modal dialog         | Injected via `EnrDialogService`                            |
| `EnrDialogService`          | Service   | Programmatic confirm dialogs      | `confirm(data: EnrConfirmDialogData): Observable<boolean>` |
| `EnrEmptyStateComponent`    | Component | Empty list placeholder            | `icon`, `title`, `description`                             |
| `EnrBannerComponent`        | Component | Top-level alert banner            | `variant`, `title`, `message`, `dismissible`               |
| `FeedbackSnackbarComponent` | Component | Toast notification popup          | Injected via `FeedbackService`                             |
| `FeedbackService`           | Service   | Global toast notification trigger | `success(msg)`, `error(msg)`, `info(msg)`, `warning(msg)`  |

```typescript
// Dialog confirmation usage
this.dialogs
  .confirm({
    title: 'Excluir Item',
    message: 'Tem certeza que deseja excluir este item da lista?',
    confirmLabel: 'Excluir',
  })
  .subscribe((confirmed) => {
    if (confirmed) this.deleteItem();
  });

// Toast feedback usage
this.feedback.success('Evento salvo com sucesso!');
```

---

## 3. Direct Replacement Guide for Angular Material

Never use raw Angular Material tags or directives in feature views. Use the canonical `Enr*` design system components:

| Raw Material Syntax (FORBIDDEN)                    | Canonical Org Component (MANDATORY)                        | Import from `@shared/ui`                  |
| -------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------- |
| `<button mat-button>` / `<button mat-flat-button>` | `<enr-button [label]="..." variant="...">`                 | `EnrButtonComponent`                      |
| `<button mat-icon-button>`                         | `<enr-icon-button icon="..." [ariaLabel]="...">`           | `EnrIconButtonComponent`                  |
| `<mat-chip-set>` / `<mat-chip>`                    | `<enr-chip [label]="..." [selected]="...">`                | `EnrChipComponent`                        |
| `<mat-card>`                                       | `<enr-surface elevation="glass">`                          | `EnrSurfaceComponent`                     |
| `<mat-form-field>` + `<input matInput>`            | `<enr-text-field [label]="..." formControlName="...">`     | `EnrTextFieldComponent`                   |
| `<mat-form-field>` + `<textarea matInput>`         | `<enr-textarea-field [label]="..." formControlName="...">` | `EnrTextareaFieldComponent`               |
| `<mat-form-field>` + `<mat-select>`                | `<enr-select-field [label]="..." [options]="...">`         | `EnrSelectFieldComponent`                 |
| `<mat-form-field>` + `<mat-datepicker>`            | `<enr-date-field [label]="..." formControlName="...">`     | `EnrDateFieldComponent`                   |
| `<mat-checkbox>`                                   | `<enr-checkbox [label]="..." [checked]="...">`             | `EnrCheckboxComponent`                    |
| `<mat-slide-toggle>`                               | `<enr-toggle [label]="..." [checked]="...">`               | `EnrToggleComponent`                      |
| `<mat-radio-group>` / `<mat-radio-button>`         | `<enr-radio-group [options]="..." [(value)]="...">`        | `EnrRadioGroupComponent`                  |
| `<mat-tab-group>` / `<mat-tab>`                    | `<enr-tabs [items]="..." [activeId]="...">`                | `EnrTabsComponent`                        |
| `<mat-stepper>` / `<mat-step>`                     | `<enr-stepper>` + `<enr-step>`                             | `EnrStepperComponent`, `EnrStepComponent` |
| `<mat-menu>` / `<button [matMenuTriggerFor]>`      | `<enr-menu [actions]="...">`                               | `EnrMenuComponent`                        |
| `<mat-icon>`                                       | `<enr-icon [name]="...">`                                  | `EnrIconComponent`                        |
| `MatDialog.open(...)` (confirmations)              | `EnrDialogService.confirm(...)`                            | `EnrDialogService`                        |
| `MatSnackBar.open(...)`                            | `FeedbackService.success(...)` / `.error(...)`             | `FeedbackService`                         |
