# Enriquece aí — Design System & Living Component Catalog

> **Version:** 2.0.0 (Consolidated)  
> **Status:** Production / Living Architecture  
> **Showcase Route:** `/design-system` _(Guarded by `superAdminGuard`)_  
> **Audience:** Core Developers, UX Designers, Feature Architects

---

## Table of Contents

1. [Brand Identity](#1-brand-identity)
2. [Tokens](#2-tokens)
3. [Typography](#3-typography)
4. [Breakpoints, Glass and Elevation](#4-breakpoints-glass-and-elevation)
5. [Canonical Iconography](#5-canonical-iconography)
6. [Component Families & Public APIs](#6-component-families--public-apis)
7. [Money Colours](#7-money-colours)
8. [Architectural Principles & Quality Standards](#8-architectural-principles--quality-standards)
9. [DOs and DON'Ts](#9-dos-and-donts)

---

## 1. Brand Identity

Enriquece aí inherits the **Branco Essencial + Usabilidade** direction of Organiza aí (same `Enr*` component library, renamed from `Org*`) and gives it a calm money tone, the palette "Cofre Claro": white, neutral components on a pale canvas, with colour reserved for what matters.

### Aesthetic Pillars

- **Colour has a job:** deep teal (`--enr-primary`, #0F766E) only for actions, indigo (`--enr-secondary`) for dates and info, gold (`--enr-accent`) for tips. Money has its own colours, each with one meaning (section 7).
- **Flat surfaces:** solid white cards with a hairline `--enr-outline-variant` border and `--enr-radius-card` (18px) corners. The one strong block of colour per page is the balance hero (`--enr-gradient-hero`).
- **Readable numbers:** Sora for titles and amounts, Plus Jakarta Sans for body text; amounts use tabular figures (`enr-amount`) so columns line up.
- **Phone first:** the household checks money on the phone. Lists are cards with one tap to mark paid and one to edit; the table appears only from the desktop breakpoint.
- **Seven usability laws** guide every screen: Jakob (bottom bar on phones), Fitts (targets ≥ 44px, 48px standard), Hick (few choices at a time; extra filters behind "Mais filtros"), Miller (group by due day, category or payment), Von Restorff (one highlighted action), Zeigarnik ("Falta pagar") and the goal-gradient effect ("X% das despesas pagas").

---

## 2. Tokens

The source of truth is `src/app/shared/ui/tokens/`; this section only names the families. Rules and rationale: [docs/knowledge/decisions/tokens-and-theming.md](docs/knowledge/decisions/tokens-and-theming.md).

| Family            | Tokens                                                                                                                                                                                                                                    | File                                                                                           |
| :---------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------- | -------- | ------------------------------------- | ------- | ------ | ------------------ | -------------------------------------------------------- | ---------------- |
| Brand             | `--enr-primary` (#0F766E teal), `--enr-secondary` (#3B5BDB indigo), `--enr-accent` (gold, tips) and their `on-` / `-container` pairs; `--enr-gradient-hero`, `--enr-on-hero`                                                              | `_semantic.scss`                                                                               |
| Usability         | `--enr-touch-min` (44px), `--enr-touch` (48px), `--enr-header-height`, `--enr-bottom-nav-height`, `--enr-progress-height`, `--enr-radius-card` (18px), `--enr-gradient-highlight`, `--enr-progress-track`, `--enr-nav-active-bg` / `-ink` | `_foundation.scss` / `_semantic.scss`                                                          |
| Status            | `--enr-error`, `--enr-warning`, `--enr-success`, `--enr-info` (+ `on-` / `-container`)                                                                                                                                                    | `_semantic.scss`                                                                               |
| Surfaces & text   | `--enr-canvas`, `--enr-surface`, `--enr-surface-container-low                                                                                                                                                                             | -                                                                                              | high`, `--enr-surface-variant`, `--enr-on-surface`, `--enr-on-surface-variant`, `--enr-on-surface-muted` | `_semantic.scss`          |
| Lines             | `--enr-outline`, `--enr-outline-variant`                                                                                                                                                                                                  | `_semantic.scss`                                                                               |
| States            | `--enr-state-hover`, `--enr-state-selected`, `--enr-scrim`                                                                                                                                                                                | `_semantic.scss`                                                                               |
| Glass & elevation | `--enr-glass-bg                                                                                                                                                                                                                           | -strong`, `--enr-glass-blur`, `--enr-glass-ring-color`, `--enr-glass-shadow`, `--enr-shadow-xs | sm                                                                                                       | md                        | lg                                                                                                                | overlay | primary` | `_semantic.scss` / `_foundation.scss` |
| Money             | `--enr-income`, `--enr-expense`, `--enr-pending` and their `-container` tints; composites `--enr-text-amount`, `--enr-text-amount-lg`                                                                                                     | `_semantic.scss`                                                                               |
| Categories        | `--enr-hue-teal                                                                                                                                                                                                                           | blue                                                                                           | indigo                                                                                                   | violet                    | grape                                                                                                             | pink    | red      | orange                                | yellow  | lime   | cyan               | gray`, mixed per theme with `--enr-category-tint`/`-ink` | `_semantic.scss` |
| Typography        | `--enr-font-body                                                                                                                                                                                                                          | display                                                                                        | mono`, `--enr-font-size-2xs…4xl                                                                          | heading                   | display`, `--enr-font-weight-_`, `--enr-line-height-_`, `--enr-letter-spacing-\*`, composites `--enr-text-display | heading | title    | body                                  | body-sm | label` | `_foundation.scss` |
| Spacing           | `--enr-space-2xs` (2px) … `--enr-space-3xl` (64px)                                                                                                                                                                                        | `_foundation.scss`                                                                             |
| Radius            | `--enr-radius-xs                                                                                                                                                                                                                          | sm                                                                                             | md                                                                                                       | lg                        | xl                                                                                                                | full    | circle`  | `_foundation.scss`                    |
| Icons             | `--enr-icon-size-sm                                                                                                                                                                                                                       | md                                                                                             | lg                                                                                                       | xl` (16 / 20 / 24 / 40px) | `_foundation.scss`                                                                                                |
| Motion            | `--enr-motion-fast                                                                                                                                                                                                                        | base                                                                                           | slow`, `--enr-motion-ease                                                                                | ease-emphasized`          | `_foundation.scss`                                                                                                |

Dark mode redefines the semantic roles on `html.dark`. There are no seasonal themes.

## 3. Typography

Plus Jakarta Sans for all UI text, Sora for titles and amounts (`--enr-font-display`, used by `--enr-text-display|heading|title|amount|amount-lg`), JetBrains Mono for code. Amounts always use tabular figures. Use the composite tokens with the `font` shorthand (`font: var(--enr-text-title)`) or the individual scale tokens; literal values fail `npm run lint:contracts`.

## 4. Breakpoints, Glass and Elevation

- Breakpoints (mixins in `_semantic.scss`): `semantic.mobile` (< 600px), `semantic.tablet` (≥ 600px), `semantic.desktop` (≥ 900px), `semantic.wide` (≥ 1200px).
- Surfaces are flat: the `--enr-glass-*` names remain, but resolve to a solid surface, no blur and a 1px `--enr-outline-variant` ring. They belong to DS surfaces only: `enr-surface`, drawers, dialogs, snackbars.
- Elevation through `--enr-shadow-*` / `--enr-glass-shadow`; radius through `--enr-radius-*`.

## 5. Canonical Iconography

All system icons use **Material Icons** and are rendered via
`<enr-icon [name]="iconName" [size]="'sm'|'md'|'lg'" [color]="colorString" />` or `<enr-icon-button>`.
Features must use the typed `EnrIcon` API rather than placing raw Material icon markup (`<mat-icon>`) or local SVGs in templates.

### Supported Canonical Icons (45 Typed Names)

1. `check_circle` — Confirm / Success
2. `error` — Alert / Error state
3. `info` — Contextual information
4. `close` — Dismiss / Close action
5. `cancel` — Cancel operation
6. `menu` — Navigation hamburger trigger
7. `account_circle` — Avatar / User profile fallback
8. `group_add` — Add collaborator / guest
9. `how_to_reg` — RSVP presence confirmation
10. `share` — Share action
11. `content_copy` — Clipboard copy
12. `event` — Calendar / Event
13. `place` — Location pin
14. `schedule` — Time / Clock
15. `delete` / `delete_outline` — Remove / Delete action
16. `edit` / `edit_note` — Edit / Modify
17. `add` / `add_circle` — Create / Add
18. `search` — Filter / Search
19. `mail` — Email
20. `phone` — WhatsApp / Phone
21. `palette` — Theme / Design system
22. `dark_mode` / `light_mode` — Theme mode toggles
23. `logout` / `login` — Auth session actions
24. `link` — URL / Hyperlink
25. `block` / `lock` — Permission restriction
26. `send` — Send invitation
27. `arrow_back` / `arrow_forward` / `arrow_forward_ios` — Directional navigation
28. `save` — Save changes
29. `download` — File / CSV export
30. `print` — Print guest list
31. `checklist` — Item wishlist
32. `person` / `group` — User and attendee indicators
33. `notifications_active` — Imminent event alert
34. `verified_user` / `verified` — Super admin and confirmed badges
35. `admin_panel_settings` — Admin privileges
36. `qr_code_2` — Event QR Code share
37. `pix` — Pix payment / rachadinha
38. `diversity_3` — Family roster selector
39. `shopping_cart` — Unclaimed item indicator
40. `person_add` — RSVP attendee dialog
41. `expand_more` — Expandable accordion / details
42. `cloud_off` — Offline network banner
43. `redeem` — Amigo oculto (secret santa) and gift options
44. `visibility` — Reveal the drawn secret santa
45. `unfold_more` / `unfold_less` — "Expandir tudo" / "Recolher tudo" over a list of folded items

---

## 6. Component Families & Public APIs

Import only from `@shared/ui`. A feature owns layout and domain content; each `Org*` component owns its visual treatment, Material tokens, interaction states, density, focus, and responsive behavior. Do not recreate component styling in a feature stylesheet.

### EnrSurfaceComponent

Uso recomendado: `<enr-surface variant="card" [atmosphere]="true">...</enr-surface>`. Variants are `card`, `panel`, `drawer`, `dialog`, and `hero`; atmosphere is opt-in and token-driven. `[flush]="true"` drops the inner padding for cards made of full-width rows with dividers (event date/place, "Lista do evento", "Minha família").

### EnrPageLayoutComponent

Uso recomendado: `<enr-page-layout maxWidth="wide">...</enr-page-layout>`. Use it as the page-width boundary, never a feature-local width recipe. On screens of 1200px and up, `narrow` and `default` take 70% of the width (at most 1440px); phones and tablets keep 600px and 960px.

### EnrPageHeaderComponent

Uso recomendado: `<enr-page-header title="Olá, " highlight="Jéssica" subtitle="…" />`. Sora title without icon (Branco Essencial); `highlight` paints the trailing words in the green highlight gradient. Actions go in `[enrPageHeaderActions]` (full width on phones, right side from tablet up).

### EnrSectionComponent

Uso recomendado: `<enr-section title="Próximos eventos" icon="event">...</enr-section>`. It provides one coherent section heading and rhythm.

### EnrButtonComponent

Uso recomendado: `<enr-button label="Salvar" icon="check" variant="primary" [gradient]="true" (pressed)="save()" />`. Supported variants are `primary`, `secondary`, `danger`, `text`, `tonal` (soft teal), `attention` (soft amber fill, no outline) and `danger-text` ("Sair da conta"); use `disabled` or `loading` instead of local state CSS. `compact` draws a 36px pill while Material keeps the 48px touch target around it. `tooltip` shows a Material tooltip (hover, focus, long press); never use a native `title`. A toggle passes `[ariaPressed]` , and a button that reveals a hint passes `[ariaExpanded]`.

### EnrIconButtonComponent

Uso recomendado: `<enr-icon-button ariaLabel="Adicionar evento" icon="add" variant="primary" (pressed)="create()" />`. The accessible label is required, and it is also shown as a Material tooltip, since an icon alone does not say what it does. `tooltip` overrides the text; `tooltip=""` turns it off. A trash can (`delete`, `delete_outline`) is always `danger` red, whatever `variant` says, because removing is destructive everywhere.

### EnrChipComponent

Uso recomendado: `<enr-chip label="Celebrativo" variant="accent" [selected]="selected()" (selectionChange)="toggle($event)" />`. Use it for compact selectable labels, not arbitrary button styling.

### EnrThemeToggleComponent

Uso recomendado: `<enr-theme-toggle [dark]="theme.isDark()" (darkChange)="theme.setMode($event ? 'dark' : 'light')" />`. The light / dark switch in the header, next to the avatar: a sun and a moon with a thumb that slides to the one in use. It holds no theme logic; the app's `ThemeService` saves the choice (and "Sistema" stays available on the profile page).

### EnrEditableChipComponent

Uso recomendado: `<enr-editable-chip placeholder="Personalizar" [value]="custom()" [selected]="!!custom()" (valueChange)="set($event)" (cleared)="clear()" />`. A Material editable chip for a value typed in place, next to the ready-made `enr-chip` options (the event category). A click, Enter or the pencil starts editing; Enter or leaving the chip commits. Escape, an empty edit or an unchanged one keeps the previous value, so an edit left half-way never wipes it; ✕ clears it. The page validates what is committed.

### EnrIconComponent

Uso recomendado: `<enr-icon name="event" size="sm" />`. Use the typed icon map instead of a raw Material icon in feature markup.

### EnrTextFieldComponent

Uso recomendado: `<enr-text-field label="Título do evento" [(value)]="title" hint="Como os convidados verão o evento." />`. With `[suffixAction]="true"`, projected `[enrFieldSuffix]` content sits inside the field end (the "Fixa / Dividir" `enr-button` of the item quantity). `[mask]` reformats what is typed (`Phone.mask`, `Quantity.mask`), `[maxLength]` caps it and `inputMode="numeric"` opens the number keyboard. Type numbers as text with a mask instead of `type="number"`, whose browser spin arrows do not match the system.

### EnrTextareaFieldComponent

Uso recomendado: `<enr-textarea-field label="Mensagem" [rows]="3" [(value)]="message" />`.

### EnrSelectFieldComponent

Uso recomendado: `<enr-select-field label="Formato" [options]="formatOptions" [(value)]="format" />`. Use only for a single choice with one to three options. Options are typed objects with `value`, `label`, and optional `disabled`.

### EnrAutocompleteFieldComponent

Uso recomendado: `<enr-autocomplete-field label="Categoria" [options]="categoryOptions" [(value)]="category" />`. Use for a single choice with four or more options. It filters typed option labels without case or diacritic sensitivity and never accepts a free-text value.

### EnrDateFieldComponent

Uso recomendado: `<enr-date-field label="Data" [(value)]="eventDate" />`. It owns the Material datepicker integration and normal field geometry.

### EnrTimeFieldComponent

Uso recomendado: `<enr-time-field label="Horário" [(value)]="eventTime" [minuteStep]="5" [quickOptions]="timeOptions" min="08:00" max="22:00" />`. Ele possui um editor `HH:mm` próprio, com menu Material para ajuste e atalhos tipados. Não use `input[type=time]` nos campos de produto.

### EnrToggleComponent

Uso recomendado: `<enr-toggle label="Enviar lembrete" [(checked)]="reminderEnabled" />`. Use a toggle for a setting that is immediately on or off.

### EnrCheckboxComponent

Uso recomendado: `<enr-checkbox label="Permitir acompanhante" [(checked)]="companionAllowed" />`. Use checkboxes for independent or multiple choices.

### EnrRadioGroupComponent

Uso recomendado: `<enr-radio-group label="Canal" [options]="channelOptions" [(value)]="channel" />`. Use it when exactly one option is selected.

### EnrTabsComponent

Uso recomendado: `<enr-tabs [items]="tabs" [(selectedId)]="activeTab" [gradient]="true" />`. It owns tab borders and responsive overflow behavior.

### EnrStepComponent

Uso recomendado: `<enr-step label="Informações">...</enr-step>`. It is only used as projected content of `EnrStepperComponent`.

### EnrStepperComponent

Uso recomendado: `<enr-stepper [orientation]="orientation()"><enr-step label="Informações">...</enr-step></enr-stepper>`. The caller supplies semantic steps; the component owns compact mobile orientation. Changing step scrolls the stepper back into view and, once the step's animation ends, focuses its first input, textarea or select.

### EnrMenuComponent

Uso recomendado: `<enr-menu triggerLabel="Mais ações" [actions]="menuActions" (actionSelected)="act($event)" />`. Actions are typed and the component owns the Material overlay surface.

### EnrNavigationListComponent

Uso recomendado: `<enr-navigation-list [items]="navigationItems" (selected)="navigate($event)" />`. Items are typed links with an id, label, href, and optional disabled state.

### EnrProgressComponent

Uso recomendado: `<enr-progress [value]="67" ariaLabel="8 de 12 confirmados" variant="success" />`. The goal-gradient bar: 6px rounded track on `--enr-progress-track`, leaf gradient fill (`success` + `gradient`, the default look for progress). Use the same bar for every progress in the app.

### EnrNavBarComponent

Uso recomendado: `<enr-nav-bar layout="bottom" [items]="navItems" [activeRoute]="currentUrl()" />`. Primary navigation only, owned by the app shell: `bottom` is the fixed phone bar (Início, Meus eventos, Perfil), `header` the segmented pills in the centre of the desktop header. Items are typed `EnrNavBarItem` (`route`, `label`, `icon`, `testId`, optional `exact`); the active link gets `aria-current="page"`.

### EnrAvatarComponent

Uso recomendado: `<enr-avatar [name]="user.displayName" [photoUrl]="user.photoURL" size="md" />`. Photo or initial on a neutral disc; wrap it in a link or button that carries the accessible name (the avatar itself is decorative). `highlighted` tints it teal for the profile header.

### EnrLogoComponent

Uso recomendado: `<enr-logo />` in the header, `<enr-logo size="lg" />` on the login screen. Calendar mark plus the gradient wordmark; the surrounding link provides the accessible name. The mark is an inline SVG animated with CSS only: every 6s the calendar hops, the check is drawn and confetti bursts from it; `[animated]="false"` and `prefers-reduced-motion` keep it still. `public/icons/favicon.svg` is the same mark, and the PNG/ICO icons are rendered from it.

### EnrNotificationMenuComponent

Uso recomendado: `<enr-notification-menu [items]="items()" (opened)="refresh()" (selected)="open($event)" />`, in the header between the theme toggle and the profile photo (wrapped by `app-notification-bell`, which supplies the items). A bell icon button with the count of new ones on its corner (amber, `9+` past nine) opening a menu: each `EnrNotificationItem` shows a person's photo or initial (`person`) or an icon, a title and one line of detail; an empty menu says "Nenhuma notificação por aqui.". Presentational: the page decides what opening one does.

### EnrSegmentedControlComponent

Uso recomendado: `<enr-segmented-control ariaLabel="Selecionar tema" [options]="themeOptions" [value]="mode()" (valueChange)="setMode($event)" />`. Two or three mutually exclusive choices shown side by side (Hick), e.g. the theme choice in Perfil. Options are typed `EnrSegmentedOption` with `value`, `label`, optional `icon` and `testId`.

### EnrDateBadgeComponent

Uso recomendado: `<enr-date-badge [date]="event.date" />`. Sky-blue month/day block at the top right of every event card (Início and Meus eventos). Announces the full date to screen readers.

### EnrFilterBarComponent

Uso recomendado: `<enr-filter-bar ariaLabel="Filtrar eventos" [options]="filters()" [values]="activeFilters()" (valuesChange)="activeFilters.set($event)" />`. Filter chips above a list, on Material's chip listbox: the chips that are on show a check, and several can be on at once. "Todos" (`ENR_FILTER_ALL`) is on by default and alone; picking another chip turns it off, and turning the last one off (or picking "Todos") brings it back. The page shows every event any chip on matches. Used on Início (Todos, Pendentes, Confirmados, Recusados, Realizados) and Meus eventos (Todos, Em breve, Agendados, Realizados, Cancelados). `EnrFilterOption.count` shows a counter, `attention` paints it amber.

### EnrSplitProgressComponent

Uso recomendado: `<enr-split-progress [total]="10" [segments]="[{ label: 'Ana', value: 4 }]" ariaLabel="Bolo de milho: 4 de 10" />`. Goal-gradient bar split by person in four leaf greens, with matching name chips below (`showLegend`). `size="md"` is the 10px "Itens completos" bar; `muted` fades completed items.

### EnrQuantityStepperComponent

Uso recomendado: `<enr-quantity-stepper [(value)]="quantity" [max]="remaining" unit="un." />`. − / + with 48px targets for picking how many of an item someone brings.

### EnrBottomSheetComponent

Uso recomendado: `<enr-bottom-sheet ariaLabel="Eu levo" [open]="open()" (closed)="open.set(false)">…</enr-bottom-sheet>`. Slides up from the bottom on phones, centred card from tablet up; traps focus and closes on Escape or scrim tap. The page owns the content and the open state. `placement="side"` turns it into a right-hand drawer from tablet up (phones keep the bottom sheet): use it for editing (an item, a family member) and keep the centred card for a quick choice such as "Eu levo". The side drawer is 480px wide. Dialogs are only for decisions that interrupt, such as confirming a removal.

### EnrInsightCardComponent

Uso recomendado: `<enr-insight-card tone="warning" label="Atenção" heading="Cartão de crédito subiu 37%">Foram R$ 11.738,00, R$ 3.192,00 acima da sua média.</enr-insight-card>`. A tip from `buildInsights()`: `warning` (amber) for something to act on, `success` (green) for good news, `info` (gold) otherwise. Actions go in `[enrInsightAction]`.

### EnrMetricCardComponent

Uso recomendado: `<enr-metric-card label="Confirmações" value="42" trend="18% nesta semana" [atmosphere]="true" />`.

### EnrDataTableComponent

Uso recomendado: `<enr-data-table [rows]="events" [columns]="eventColumns" [actionTemplate]="actions" (rowActivated)="open($event)" />`. A feature fornece apenas dados, colunas tipadas e o template de ações; o componente é o único proprietário da tabela Material e de seus tokens visuais.

### EnrBadgeComponent

Uso recomendado: `<enr-badge label="Novo" variant="success" icon="check" />`. Variants are semantic and the gradient can be disabled per use. Status tags are uppercase and filled (Confirmado green, Pendente amber, Recusado and Cancelado red). A category tag takes `[hue]="hueColor(category.hue)"`: a tint, text and thin outline in that category's own colour, never the exact green, amber or red of the status tags. `[pill]="true"` gives a sentence-case counter.

### EnrConfirmDialogComponent

Uso recomendado: inject `EnrDialogService` and call `confirm({ title, message, confirmLabel, cancelLabel })`; do not open a feature-local Material dialog for confirmations. Anything that deletes, removes or cancels passes `tone: 'danger'` (red top edge, red badge, red confirm button) and asks first: cancelling an event or an RSVP, and removing an item, a family member, a collaborator or an admin. `icon` picks the badge (`delete_outline` by default, `cancel`, `block`); `cancelLabel` names what staying means ("Manter evento", "Continuo indo"), defaulting to "Voltar" so it never reads like the cancel action itself. On phones the buttons stack full width with the confirm on top. For a third way out, `choose({ ..., extraLabel })` adds a middle button (`enr-confirm-extra`) and returns `'confirm' | 'extra' | 'cancel'` (`EnrDialogChoice`), e.g. "Qual telefone fica?" or "Substituir / Adicionar como outra pessoa".

### EnrEmptyStateComponent

Uso recomendado: `<enr-empty-state icon="event" title="Nenhum evento" description="Crie o primeiro evento para começar." />`.

### EnrCardHeaderComponent

Uso recomendado: `<enr-card-header heading="Rachadinha via Pix" subheading="Contribua com o evento!" />` at the top of every card. No icon badge: the heading carries the card; a decorative icon beside every title added noise and looked generic.

### EnrCopyButtonComponent

Uso recomendado: `<enr-copy-button label="Copiar link" copiedMessage="Link copiado!" [value]="eventUrl()" />`; it owns the clipboard and the confirmation toast so presentational components stay service-free. When the browser refuses clipboard access (in-app webviews), it shows `failedMessage` as an error toast and does not emit `copied`.

### EnrLoadingStateComponent

Uso recomendado: `<enr-loading-state label="Carregando eventos..." />` for any region that waits on data; it renders the spinner and the announced message, so features never import `MatProgressSpinner`.

### EnrSkeletonComponent

Uso recomendado: `<enr-skeleton class="dashboard__skeleton-title" />` (or `shape="circle"`) as a placeholder; the feature class only sets width and height, the pulse and colour belong to the component.

### EnrExpansionPanelComponent

Uso recomendado: `<enr-expansion-panel heading="Família leva 2 itens" icon="assignment" [(expanded)]="open"><span enrExpansionSummary>1/2 comprados</span>…</enr-expansion-panel>` for collapsible summaries inside a card (Miller: details stay one tap away). Outline only, leaf-green icon and summary. The summary keeps its own width, sits `--enr-space-md` away from the chevron, and a long heading ends in an ellipsis, so they never overlap in a narrow drawer; keep the summary short ("Nenhum", "2 selecionados", "+2 · 3 itens").

### EnrTooltipComponent

Uso recomendado: `<enr-tooltip [text]="event().location"><p class="ellipsis">{{ event().location }}</p></enr-tooltip>`. Material tooltip over any content, e.g. the full text of a line cut with an ellipsis. Buttons use their own `tooltip` input instead. Features never use the native `title` attribute (`feature-native-tooltip`) nor a native `<button>` (`feature-raw-button`).

### FeedbackSnackbarComponent

Uso recomendado: inject `FeedbackService` and call `success`, `info`, `warning`, or `error`; the snackbar component is service-owned rather than placed in feature templates.

### EnrBannerComponent

Uso recomendado: `<enr-banner variant="info" message="Convites enviados." />` for persistent contextual feedback.

### EnrAmountComponent

Uso recomendado: `<enr-amount [cents]="t.amount" [kind]="t.kind" />`. Every money value on screen. Takes whole cents; with `kind` it writes the sign and takes the money colour ("− R$ 52,00" coral, "+ R$ 5.500,00" green); `tone="auto"` colours a balance by its sign; `size="sm|md|lg"`; `[muted]="true"` for a paid bill. Never format money by hand in a feature.

### EnrPeriodSwitcherComponent

Uso recomendado: `<enr-period-switcher [kinds]="periodOptions" [kind]="period().kind" [label]="periods.label()" (kindChange)="setKind($event)" (step)="periods.step($event)" />`. Mês / Trimestre / Semestre / Ano plus arrows. Presentational: `PeriodService` owns the period, shared by Painel and Lançamentos.

### EnrBarListComponent

Uso recomendado: `<enr-bar-list [items]="categoryBars()" [interactive]="true" (itemActivated)="openCategory($event)" />`. Ranked horizontal bars, each in its own colour, the longest filling the row; `limit` draws a budget mark. With `interactive` each row is a 48px button.

### EnrMonthChartComponent

Uso recomendado: `<enr-month-chart [points]="chartPoints()" />`. Receitas (green) and despesas (coral) side by side per month on one scale, with a legend; each month has a text description for screen readers.

### EnrDrawerPanelComponent

Uso recomendado: `<enr-drawer-panel heading="Nova despesa" eyebrow="Novo lançamento" (closed)="closed.emit()"> <form>…</form> <ng-container enrDrawerActions>…</ng-container> </enr-drawer-panel>`. The frame of every form in the side drawer: title and close on top, scrolling form, actions fixed at the bottom within reach of the thumb. Keep secondary actions as `enr-icon-button` so the footer stays one line on a phone.

### EnrListRowComponent

Uso recomendado: `<enr-list-row testId="recurring-item" (pressed)="edit(rule)"> <span>…</span> <span enrRowTrailing>…</span> </enr-list-row>`. One tappable row of a list; the whole row is one button (≥ 48px, hover tint, focus ring). `[enrRowLeading]` content sits before the button, for its own control (the "paid" check of an entry); `[muted]` dims it.

### EnrSwatchPickerComponent

Uso recomendado: `<enr-swatch-picker [options]="hueOptions" [value]="hue()" (valueChange)="setHue($event)" />`. One colour from round 48px swatches, as a radio group (`CATEGORY_HUE_OPTIONS` for categories and payment methods).

### Component-first authoring contract

New work begins with a public `Org*` component. If the API is missing, add a standalone OnPush component in `shared/ui`, its focused unit test, a design-system preview, and this recommended usage before using it in a feature. The `/design-system` route is the live source for all documented APIs.

## APIs legadas de compatibilidade

Não usar em novo código. As diretivas de compatibilidade foram removidas: `EnrSurfaceDirective`, `EnrFormGridDirective`, `EnrFormFieldDirective`, `EnrFieldLabelDirective`, `EnrButtonDirective`, `EnrIconButtonDirective` e `EnrChipDirective`. `EnrSurfaceComponent`, os componentes de layout, campos, seleção e ações são a fonte única de estilo e comportamento; telas não aplicam diretivas visuais nem tokens internos do Material.

---

## 7. Money Colours

Money never borrows the brand colours, and each money colour has one meaning in every screen and theme. Colour is never the only signal: amounts carry a sign and statuses carry a word.

| Meaning                 | Token                                       | Where                                                 |
| :---------------------- | :------------------------------------------ | :---------------------------------------------------- |
| Receita, recebido, pago | `--enr-income` / `--enr-income-container`   | `enr-amount kind="receita"`, "Pago" badge, paid check |
| Despesa, vencido        | `--enr-expense` / `--enr-expense-container` | `enr-amount kind="despesa"`, "Vencido" badge, overdue |
| Pendente                | `--enr-pending` / `--enr-pending-container` | pending check, "Pendente" badge, warning tips         |
| Tip                     | `--enr-accent-container`                    | `enr-insight-card` (info)                             |
| Category                | `--enr-hue-*` via `hueColor()`              | outlined category badges, bars, dots                  |

Category hues are outlined and tinted, never filled like the status badges, so "Saúde" in red never reads as "Vencido".

---

## 8. Architectural Principles & Quality Standards

1. **Standalone Components Only:** All components use `standalone: true` (Angular 21+ default). No `NgModules`.
2. **ChangeDetectionStrategy.OnPush:** Mandatory on every component. State must flow through Angular Signals (`signal`, `computed`, `effect`, `input`, `output`, `model`).
3. **Template & Style Separation:** Every component has distinct `.ts`, `.html`, and `.scss` files. No inline templates or inline styles.
4. **SCSS BEM Architecture:** Class naming follows strictly `.enr-[block]__[element]--[modifier]`.
5. **Zero Horizontal Overflow:** `document.documentElement.scrollWidth <= window.innerWidth + 1` across all viewports.
6. **WCAG 2.1 AA Accessibility:**
   - Interactive touch targets $\ge 48\text{px} \times 48\text{px}$.
   - All interactive controls have accessible `aria-label`, `aria-expanded`, `aria-current`, or `aria-live`.
   - Color contrast ratio $\ge 4.5:1$ for normal text, $\ge 3:1$ for large text and UI components.
7. **Strict TypeScript & Contracts:** `noImplicitAny: true`, zero `any` usage. Features must pass `node scripts/validate-ui-contracts.mjs --strict`.

---

## 9. DOs and DON'Ts

### DO

- Import UI components exclusively from `@shared/ui`.
- Use `<enr-surface>` for card, panel, drawer, dialog, and hero containers.
- Use `--enr-*` semantic tokens rather than hardcoded hex values in stylesheets.
- Use `<enr-icon>` or `<enr-icon-button>` with typed `EnrIconName` for all iconography.
- Test layouts with both Light and Dark themes and across $320\text{px}$, $600\text{px}$, and $1200\text{px}$ viewports.
- Use `FeedbackService` for user notifications and alerts.

### DON'T

- Do NOT write custom `.mat-mdc-*` CSS overrides in feature components.
- Do NOT use any `<mat-*>` tag or import anything from `@angular/material` in features; add an `Enr*` primitive instead.
- Do NOT use `!important`, `--mdc-*` tokens, `.dark` selectors or literal font sizes/weights/durations; use `--enr-*` tokens.
- Do NOT nest multiple glassmorphic borders creating double rings.
- Do NOT create buttons with touch targets smaller than $48\text{px} \times 48\text{px}$.
- Do NOT paint non-actions teal; teal means "tap here". Dates and info are indigo; money uses only the money colours (section 7).
- Do NOT add a hamburger menu or side drawer for app navigation; destinations live in the bottom bar (phone) and header (desktop), account settings in Perfil.
- Do NOT use `ChangeDetectionStrategy.Default`.
- Do NOT introduce a new feature-local directive as a styling API when a standalone component can own the contract.
