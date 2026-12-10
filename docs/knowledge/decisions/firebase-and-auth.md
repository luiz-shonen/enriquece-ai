---
type: decision
title: Firebase, auth and permissions
status: active
enforced_by:
  - firestore.rules
  - e2e/rules/wallets.rules.test.ts
related: [routes-and-domains.md, money-and-wallets.md]
---

# Firebase, auth and permissions

- Modular Firebase SDK through `FirebaseService` and `FirestoreGateway`; features never import `firebase/*`. Money reads and writes go through `FinanceService` only.
- Sign-in with Google (and e-mail + password at `/login?senha`, for test accounts). No anonymous sessions.
- **The Firebase project `enriquece-ai` still has to be created.** The ids in `src/environments/firebase-config.ts` are placeholders; the web API key comes from the ignored `public/runtime-config.js` (copy `runtime-config.example.js`). Until then, "Experimentar sem conta" runs everything in the browser.
- `firestore.rules`: a wallet and everything under it is readable and writable only by its `memberIds`; an account creates only `wallets/{its uid}` with itself as the only member; only the owner changes `memberIds`. Entries are checked for kind, status, nature, whole-cent amount, month and day formats and text sizes. `users/{uid}` is the person's own profile.
- Super admins (`AuthService.isSuperAdminEmail`) only unlock the design system catalog and the version footer.
