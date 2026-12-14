# Enriquece aí — Agent Guidelines

Angular 22 + Angular Material 22 + Supabase app for a household's money (pt-BR UI): receitas, despesas, fixed entries launched every month, debts, what is left to pay, by month, quarter, half or year, with tips on where to save. Same architecture and design system as Organiza aí (`Org*` became `Enr*`). This file is the entry point for every agent (`CLAUDE.md` and `GEMINI.md` point here). Keep it short: details live in the files below.

## Read before working

1. [`docs/knowledge/index.md`](docs/knowledge/index.md) — decisions and gotchas, one concept per file (Open Knowledge Format). Read only the ones your task touches.
2. [`DESIGN.md`](DESIGN.md) — `Enr*` component catalog and public APIs.
3. [`README.md`](README.md) — setup, commands, routes.

## Non-negotiables

- Standalone, `OnPush`, signals, `@if`/`@for`, `templateUrl` + `styleUrl`, no `any`.
- Pages (`*.container.ts`) own data and side effects; presentational components use only `input()`/`output()`. Money reads and writes go through `FinanceService` → `FinanceBackend` (Supabase or the demo); a database change is a new file in `supabase/migrations/`.
- Features use only `Enr*` components from `src/app/shared/ui`. No `@angular/material` import, `<mat-*>` tag, native `<button>` or `.mat-*` selector outside `shared/ui` and `src/app/app.*`. Missing primitive? Add it to the DS first and document it in `DESIGN.md`.
- Styling only through `--enr-*` tokens (`shared/ui/tokens/`): no `!important`, no hex, no literal font sizes/weights/line heights/letter spacing/transition durations, no `.dark` selectors, no `--mdc-*`.
- Money: whole cents, months `"2026-11"`, days `"2026-11-07"`, shown only through `enr-amount` / `formatMoney`; money colours have one meaning each (see `docs/knowledge/decisions/money-and-wallets.md` and `DESIGN.md` §7).
- Mobile first, zero horizontal overflow, touch targets ≥ 48px, WCAG 2.1 AA. Every change must work on a phone (cards) and on desktop (table, pages up to 70% of the width from 1200px).

## Before you finish

```bash
npm run quality   # ESLint (src, scripts, e2e), Stylelint, UI contracts, script tests, Prettier
npm test
npm run build
npm run test:e2e  # Playwright on the demo data, port 4310
npm run test:db   # RLS smoke test on a local Supabase (npx supabase start), when touching supabase/
```

Behaviour changes ship with a test. If you learned something non-obvious, add or update one file in `docs/knowledge/`; if a script can check it, add the check and reference it in `enforced_by`.
