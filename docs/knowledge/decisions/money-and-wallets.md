---
type: decision
title: Money, wallets, fixed entries and tips
updated: 2026-11-26
enforced_by:
  - src/app/core/utils/finance.utils.spec.ts
  - src/app/core/utils/money-period.utils.spec.ts
  - src/app/features/transactions/transactions.filters.spec.ts
  - e2e/rules/wallets.rules.test.ts
  - e2e/tests/journeys/money.spec.ts
---

# Money, wallets, fixed entries and tips

## Data

- Everything of a household lives in `wallets/{walletId}`: `transactions`, `recurring` (fixed entries), `categories`, `paymentMethods`, and the wallet document with `memberIds` and `settings`. Today `walletId` is the uid of whoever signed in; sharing with another person means adding their uid to `memberIds`, which only the owner may change (`firestore.rules`).
- The first sign-in creates the wallet with the default categories (`DEFAULT_CATEGORIES`) and one "Pix" payment method (`FinanceService.ensureWallet`).
- **Amounts are whole cents** (`int`), always positive; `kind` (`despesa` / `receita`) says which way it goes. Never store reais as floats. Show money only through `enr-amount` or `formatMoney`.
- **Months are `"2026-11"`, days `"2026-11-07"`**, local calendar, no time zone. `month` is the month an entry counts in ("Mês" in the old Notion sheet); `dueDate` can be in another month.
- `status` is `pendente` or `pago` (paid for a despesa, received for a receita); `paidAt` is the day it moved. An entry is overdue (`isOverdue`) while pending and past its due day.
- `nature` is `fixa` or `variavel`; entries launched by a fixed rule are always `fixa`.

## Fixed entries (`recurring`)

- A rule launches one pending entry per month from `startMonth`, on `dueDay` (clamped to the month's last day), until `endMonth` or its last installment. Installments are numbered from `startMonth` ("Parcela carro 08/18").
- With `settings.autoLaunchRecurring` on (default), the app launches the current and the next month by itself when the data loads. Each launched month is added to the rule's `launchedMonths`, so **an entry the person deleted never comes back**; an entry that already exists for the rule and month is never launched twice.
- Editing a rule updates its **pending** entries from the current month on; paid entries keep their history. Deleting a rule removes its pending entries from this month on.
- Creating a new `fixa` entry offers "Lançar sozinha todo mês", which creates the rule and links the entry to it.

## Periods

`Period` is a month, quarter, half or year (`kind` + `year` + `index`). `PeriodService` holds the one on screen for the tab's session, shared by Painel and Lançamentos; changing the kind keeps the same months ("novembro" → "4º trimestre").

## Tips (`buildInsights`)

Pure and deterministic, in this order of urgency: overdue bills, bills due within 7 days, spending above income (or the saving rate), fixed costs above 60% of income, a category ≥ 30% and ≥ R$ 100 above its average of the 3 months before, one category ≥ 35% of spending, budgets passed or at 85%, 4+ small fixed entries (subscriptions), installments ending. Each tip says why in its own text. A new tip gets a case in `finance.utils.spec.ts`.

## Lançamentos

- Filter chips of one dimension add up (Pendentes or Vencidos), different dimensions narrow (Despesas and Pendentes); search reads description, notes and the amount. The Painel links in with `?categoria=`, `?tipo=`, `?status=`.
- The columns the person picks (`settings.visibleColumns`) are the details on each card on a phone and the table columns from the desktop breakpoint. Description and amount always show.

## Demo

"Experimentar sem conta" (`core/demo`) runs the whole app on sample data in `window.__MOCK_DOCUMENTS__`, the same store the E2E tests use, saved to localStorage. It never calls Firebase. The E2E suite opens the app this way (`e2e/helpers/demo.helper.ts`).
