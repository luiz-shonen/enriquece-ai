---
type: decision
title: Routes and feature domains
status: active
enforced_by:
  - src/app/app.routes.spec.ts
  - src/app/core/utils/navigation.utils.spec.ts
related: [supabase-and-auth.md, money-and-wallets.md]
---

# Routes and feature domains

| Route            | Folder                   | Access            |
| ---------------- | ------------------------ | ----------------- |
| `/`              | `features/dashboard`     | `authGuard`       |
| `/lancamentos`   | `features/transactions`  | `authGuard`       |
| `/fixas`         | `features/recurring`     | `authGuard`       |
| `/ajustes`       | `features/settings`      | `authGuard`       |
| `/login`         | `features/auth/login`    | public            |
| `/design-system` | `features/design-system` | `superAdminGuard` |

- The five signed-in pages are the bottom bar on a phone and the header navigation on a larger screen; the avatar opens Ajustes. They show no back arrow.
- Every money page needs an account (or the demo); a visitor is sent to `/login`, which only follows app paths in `?redirect=`.
- The form drawers (lançamento, fixa, dívida, categoria, forma de pagamento) are opened through `DrawerService` and rendered by the app shell (`app.html`), so any page can open them.
