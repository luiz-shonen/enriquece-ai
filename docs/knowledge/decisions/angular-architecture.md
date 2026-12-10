---
type: decision
title: Angular architecture and component roles
status: active
supersedes: [AD-001, AD-002, AD-003, AD-011]
enforced_by:
  - eslint.config.mjs#prefer-standalone
  - eslint.config.mjs#prefer-on-push-component-change-detection
related: [design-system.md, styling-rules.md, money-and-wallets.md]
---

# Angular architecture and component roles

- Standalone components only; `ChangeDetectionStrategy.OnPush` on every component.
- Control flow `@if` / `@for` / `@switch` / `@let`; never structural directives.
- Local state with `signal()`, `computed()`, `input()`, `output()`, `model()`. RxJS only for Firestore streams.
- Always `templateUrl` + `styleUrl`.
- Strict TypeScript, no `any`. Interfaces and form types live in `src/app/core/models/`.
- The header has a light / dark switch (`enr-theme-toggle`) next to the avatar; "Sistema" is in Ajustes.
- Product behaviour of money (cents, months, fixed entries, tips) is in
  [money-and-wallets](money-and-wallets.md); money is shown only through `enr-amount` / `formatMoney`.

- Every field people type in is checked by a value object in `src/app/core/value-objects/`:
  - `TransactionDescription` (entries and fixed entries), `ShortName` (categories, payment methods), `EntryNotes`, `Email` and `PersonName`.
  - Amounts are typed with `maskMoneyInput` and read with `parseMoney` (whole cents).
- Each value object has `validate(raw)`, which returns the error message or null (empty values pass, so `required` handles them); pages save `normalizePlainText(value)`.
- How forms use them:
  - Reactive forms pair `valueObjectValidator(Vo.validate)` with `requiredText`, and show messages with `fieldError(control, requiredMessage)`.
  - Signal forms show their errors after the first submit.
- Free text refuses `< > { }` and control characters.
- `enr-text-field` takes `[mask]` (for example `maskMoneyInput`) and `[maxLength]`.
- `firestore.rules` checks the same fields on the server, with looser limits (see [firebase-and-auth.md](firebase-and-auth.md)).

## Four component roles

| Role            | File                              | May inject                                                        | Talks through                                                       |
| --------------- | --------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| Page (smart)    | `*.container.ts`                  | domain services, router                                           | —                                                                   |
| Drawer / dialog | `*-drawer.component.ts`           | `FormBuilder` only                                                | `input()` data in, `output()` result out; opened by `DrawerService` |
| Presentational  | `*.component.ts`                  | nothing (FormBuilder for its own form is fine)                    | `input()` / `output()`                                              |
| Design System   | `shared/ui/**/enr-*.component.ts` | generic UI behaviour only (Clipboard, Overlay, `FeedbackService`) | inputs, outputs, content slots                                      |

A drawer that must save something before it closes (the RSVP drawer adding a family member) receives a callback in its data, for example `RsvpDrawerRequestData.addFamilyMember`; the page implements it with the domain service and shows the feedback, so the drawer still injects nothing but `FormBuilder`.

A presentational component never injects a domain service. When it needs a side effect that is purely UI (copy to clipboard and confirm), use the DS primitive that owns it (`enr-copy-button`). When it needs a domain side effect, emit an output and let the page handle it.

Reactive forms belong to the page or to the drawer that edits one thing (`TransactionDrawerComponent`); a section component receives its typed `FormGroup` as an input.

Example: `features/transactions/` — `TransactionsContainer` owns the data, filters and saving; `app-transaction-item` (shared) is presentational and only emits `statusChange` and `opened`.
