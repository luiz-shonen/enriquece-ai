---
type: decision
title: Money, wallets, fixed entries and tips
updated: 2026-11-26
enforced_by:
  - src/app/core/utils/finance.utils.spec.ts
  - src/app/core/utils/money-period.utils.spec.ts
  - src/app/features/transactions/transactions.filters.spec.ts
  - src/app/core/utils/debt-import.utils.spec.ts
  - supabase/tests/rls_smoke.sql
  - e2e/tests/journeys/debts.spec.ts
  - e2e/tests/journeys/money.spec.ts
---

# Money, wallets, fixed entries and tips

## Data

- Everything of a household lives in one wallet: `transactions`, `recurring_rules` (fixed entries), `debts`, `categories`, `payment_methods`, with `wallet_members` and `wallet_invites` (tables in Supabase, see [supabase-and-auth](supabase-and-auth.md)). Several people share one wallet by invite.
- The first sign-in creates the wallet with the default categories and one "Pix" payment method (`ensure_wallet()` in the database).
- **Amounts are whole cents** (`int`), always positive; `kind` (`despesa` / `receita`) says which way it goes. Never store reais as floats. Show money only through `enr-amount` or `formatMoney`.
- **Months are `"2026-11"`, days `"2026-11-07"`**, local calendar, no time zone. `month` is the month an entry counts in ("Mês" in the old Notion sheet); `dueDate` can be in another month.
- `status` is `pendente` or `pago` (paid for a despesa, received for a receita); `paidAt` is the day it moved. An entry is overdue (`isOverdue`) while pending and past its due day.
- `nature` is `fixa` or `variavel`; entries launched by a fixed rule are always `fixa`.

## Fixed entries (`recurring`)

- A rule launches one pending entry per month from `startMonth`, on `dueDay` (clamped to the month's last day), until `endMonth` or its last installment. Installments are numbered from `startMonth` ("Parcela carro 08/18").
- With `settings.autoLaunchRecurring` on (default), the app launches the current and the next month by itself when the data loads. Each launched month is added to the rule's `launchedMonths`, so **an entry the person deleted never comes back**; an entry that already exists for the rule and month is never launched twice.
- Editing a rule updates its **pending** entries from the current month on; paid entries keep their history. Deleting a rule removes its pending entries from this month on.
- Creating a new `fixa` entry offers "Lançar sozinha todo mês", which creates the rule and links the entry to it.

## Debts

- A debt is who is owed (`creditor`), what (`description`) and how much is still owed (`totalAmount`) when it is registered. With installments, a fixed rule with `debtId` launches them (numbered from the next one to pay) and `totalAmount` is installments left × their amount; the drawer can suggest the amount from the loan and monthly interest (Price table, `priceInstallment`).
- What is paid is every paid entry with that `debtId`: installments and extra payments ("Pagamento extra" registers a paid despesa today). `debtProgress` gives paid, left, percent, installments paid and the last month.
- "Quitar" marks it `quitada`, pauses its rule and removes pending installments; deleting removes the debt, its rule and pending installments, and keeps paid entries as history (their `debtId` becomes null).
- The Painel shows what is left across active debts; a tip warns when debt payments take 30% or more of the period's receitas.

## Import from Notion

`parseNotionCsv` reads the CSV the old Notion "Despesas/Receitas" database exports: Descrição, Status, Tipo, Valor, Tipo da categoria, Mês, Vencimento, Forma de Pagamento (Notion's links stripped). Dates in any Notion format, "08/18" in the description as the installment, payment methods created when missing ("Luiz - NuBank" → owner Luiz, name NuBank). Lines without a value or month are listed as problems, not imported.

## Periods

`Period` is a month, quarter, half or year (`kind` + `year` + `index`), or six rolling months from a month (`seis-meses`, which steps one month at a time). The quick views of the old Notion sheet are presets: Este mês, Mês que vem, Próximos 6 meses, Ano atual (`app-period-bar`). `PeriodService` holds the one on screen for the tab's session, shared by Painel and Lançamentos; changing the kind keeps the same months ("novembro" → "4º trimestre").

## Tips (`buildInsights`)

Pure and deterministic, in this order of urgency: overdue bills, bills due within 7 days, spending above income (or the saving rate), fixed costs above 60% of income, a category ≥ 30% and ≥ R$ 100 above its average of the 3 months before, one category ≥ 35% of spending, budgets passed or at 85%, 4+ small fixed entries (subscriptions), installments ending. Each tip says why in its own text. A new tip gets a case in `finance.utils.spec.ts`.

## Lançamentos

- Filter chips of one dimension add up (Pendentes or Vencidos), different dimensions narrow (Despesas and Pendentes); search reads description, notes and the amount. The Painel links in with `?categoria=`, `?tipo=`, `?status=`.
- The columns the person picks (`settings.visibleColumns`) are the details on each card on a phone and the table columns from the desktop breakpoint. Description and amount always show.

## Demo

"Experimentar sem conta" (`core/demo`) runs the whole app on sample data in the browser (`DemoBackend`, saved to localStorage), with two debts and the fixed entries of the old sheet. It never calls Supabase. The E2E suite opens the app this way (`e2e/helpers/demo.helper.ts`).
