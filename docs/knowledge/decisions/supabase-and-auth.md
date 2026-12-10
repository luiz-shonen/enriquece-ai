---
type: decision
title: Supabase, sign-in and permissions
status: active
enforced_by:
  - supabase/migrations/20261209000000_initial_schema.sql
  - supabase/tests/rls_smoke.sql
  - src/app/features/auth/login/login.container.spec.ts
related: [routes-and-domains.md, money-and-wallets.md]
---

# Supabase, sign-in and permissions

- Project `tzcjigcatgwhetbenhwz` (`src/environments/supabase-config.ts`). The anon key there is public by design: what anyone may do is decided by row level security. The `service_role` key never goes into the app or the repo.
- The app talks to Supabase only through `FinanceBackend` (`core/data/`): `SupabaseBackend` for accounts, `DemoBackend` for "Experimentar sem conta". `app.config.ts` picks one at start-up; entering or leaving the demo reloads the page.
- **Sign-in**: an e-mail link (`signInWithOtp`, default, no password), e-mail + password (`/login?senha`, "Criar conta" sends a confirmation e-mail), and Google (`signInWithOAuth`). Supabase sends people back to the app's base URL; the allowed URLs are the GitHub Pages address and `http://localhost:4200/**` (Authentication → URL Configuration).
- **Google** needs a Google Cloud OAuth client (Web application, redirect `https://tzcjigcatgwhetbenhwz.supabase.co/auth/v1/callback`) pasted in Authentication → Sign In / Providers → Google. Until then the button says it is not enabled yet.
- **E-mails**: Supabase's built-in sender only delivers to the project team's addresses and a few per hour. To let other people (Jéssica) sign in by link or confirm a password account, set a custom SMTP (Authentication → Emails → SMTP) or enable Google.
- **Data**: every table hangs off `wallets` and is readable and writable only by `wallet_members` (`is_wallet_member()`); `ensure_wallet()` returns the person's current wallet, joins one an invite is waiting for, or creates one with the default categories. Members change a wallet's `name` and `settings`, never its owner; only the owner removes others; anyone may leave. Invites are rows of `wallet_invites` by e-mail, visible to the wallet and to that e-mail.
- **Realtime**: every table is in the `supabase_realtime` publication; the backend refetches a table on any change (DELETE events cannot be filtered, so any delete refetches).
- Super admins (`AuthService`, by e-mail) only unlock the design system catalog and the version footer.
