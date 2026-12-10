---
type: decision
title: Development workflow
status: active
date: 2026-11-02
supersedes: [AD-012, AD-013, AD-042, AD-043, AD-045]
enforced_by:
  - package.json#scripts.quality
  - .husky/commit-msg
  - .github/workflows/ci.yml
  - .github/workflows/cd.yml
  - .github/workflows/gemini-review-comment.yml
related: [testing.md]
---

# Development workflow

Spec-Driven Development (spec.md → design.md → tasks.md → validation.md per feature) is retired. The specs went stale after the first change and the executable checks were what actually protected the code. They are kept in git history under the tag `archive/sdd`.

## How a change is made now

1. State the goal and the acceptance check in the issue or PR description (a few lines).
2. Write or adjust the test that proves it (unit, rules or E2E).
3. Implement.
4. Run `npm run quality` (ESLint, Stylelint, `lint:contracts`, Prettier) and `npm run build`.
5. If the change taught something non-obvious, add or update one file in `docs/knowledge/` (`type: decision` or `type: gotcha`). If the rule can be checked by a script, add the check and list it in `enforced_by`.

## Toolchain

- Conventional Commits (commitlint); Husky runs lint-staged on pre-commit.
- `npm run quality` also runs the repository script tests (`npm run test:scripts`).
- `npm run pr:create` pushes the branch and opens the PR with the personal `GH_TOKEN` from `.env.local`, so a corporate `gh` login is never used.
- CI (`ci.yml`, every PR and push to `main`): Prettier, ESLint, Stylelint, design system contracts, script tests, Vitest and a production build; then Playwright on desktop and Pixel 5 (the demo data, no network).
- CD (`cd.yml`, every push to `main`): `supabase db push` applies new files of `supabase/migrations/` (only when the `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD` secrets exist; otherwise a warning), then builds with `--base-href /enriquece-ai/`, copies `index.html` to `404.html` (GitHub Pages has no rewrites) and publishes to https://luiz-shonen.github.io/enriquece-ai/.
- CD writes `public/runtime-config.js` with `app` (`version` = run number, `commit`, `deployedAt`). Only the super admins see it, bottom right ("Versão 42 · 3777074 · 25/11 20:30"; "Versão local" without it), to check a change is live (`app.spec.ts`).
- A database change is a new file `supabase/migrations/<timestamp>_<name>.sql`, never an edit of an applied one. The first migration was applied from the SQL editor and recorded in `supabase_migrations.schema_migrations`.
- Queued fixes are tested and committed locally phase by phase, and pushed once at the end.
