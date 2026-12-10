---
type: decision
title: Token layers and dark mode
status: active
date: 2026-11-01
supersedes: [AD-033, AD-036, AD-040]
enforced_by:
  - scripts/validate-ui-contracts.mjs#undefined-token
  - scripts/validate-ui-contracts.mjs#dark-mode-selector
related: [styling-rules.md, ../gotchas/undefined-token-renders-nothing.md]
---

# Token layers and dark mode

All tokens live in `src/app/shared/ui/tokens/`, in two files:

| File               | Holds                                                                         | Example                                                          |
| ------------------ | ----------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `_foundation.scss` | scales: font sizes, weights, line heights, spacing, radii, icon sizes, motion | `--enr-font-size-sm`, `--enr-motion-fast`                        |
| `_semantic.scss`   | roles in Material 3 vocabulary, light on `:root`, dark on `html.dark`         | `--enr-on-surface`, `--enr-outline-variant`, `--enr-state-hover` |

`styles.scss` bridges `--mat-sys-*` to the semantic layer, so Material follows every theme without overrides.

## Rules

- Use semantic roles in components; there is one name per role. Removed synonyms: `--enr-text-primary` → `--enr-on-surface`, `--enr-text-secondary` → `--enr-on-surface-variant`, `--enr-text-muted` → `--enr-on-surface-muted`, `--enr-border` → `--enr-outline-variant`, `--enr-radius-pill` → `--enr-radius-full`, `--enr-danger` → `--enr-error`.
- Dark mode is a token swap inside `tokens/`. Components never write `.dark &` or `:host-context(.dark)`; if a value must differ in dark, add a semantic token with both values.
- There are no seasonal themes. The palette "Cofre Claro" (teal actions, indigo info, money colours with one meaning each) is the same on every screen; see `DESIGN.md` section 7.
- Colours a drawing needs beyond the palette (wood, leaves, fire, gold, snow) live in `tokens/_ornament.scss` (`$ornament-colors`), turned into `--ornament-*` properties by the component that draws; never hex in a component.
- Every referenced `var(--enr-*)` must exist. A `var()` with a fallback is an optional component hook and is allowed.
- `--mat-sys-*` is read only by the bridge and the DS; features read `--enr-*`.
