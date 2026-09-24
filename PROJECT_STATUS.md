# Easy Poker Ledger — Project Status / Handoff

**Last updated:** 2026-09-24
**App version:** `0.4.0` (canonical source: `package.json`)
**Branch:** `main` — clean at time of writing
**Production:** https://easy-poker-ledger.vercel.app

This file is a handoff snapshot. `CLAUDE.md` holds the working rules and
architectural constraints and remains the authoritative context file — read it
first. This document covers current state, known issues and planned work.

---

## 1. What Easy Poker Ledger is

A mobile-first personal poker tracker and opponent notebook for **offline/live**
poker sessions. Single-operator hobby project (Ivan Istomin, an individual).

Core user value:

- record live poker sessions (date, times, location, currency, stakes, buy-ins,
  cash-out, participants, notes)
- derived statistics (total result, sessions, time played, hourly, cumulative
  chart, monthly breakdown) with filtering
- a private player notebook (profiles, tags, ordered notes)
- manual JSON backup / restore
- cloud sync across devices via Supabase

Explicitly **not** a gambling operator, casino, or payment processor. No real
money moves through the app.

---

## 2. Stack and architecture

- React 19 + TypeScript + Vite 8 (Rolldown)
- React Router 7 (`BrowserRouter`, SPA)
- Supabase (Auth + Postgres, RLS)
- Vercel hosting
- PWA via `vite-plugin-pwa` (Workbox `generateSW`)
- Capacitor 8 for a native iOS wrapper
- `@vercel/analytics` for web page views
- oxlint for linting. **No test framework is installed.**

### Key conventions

- Plain React context providers for state. No Redux/Zustand/React Query.
- Plain CSS. No UI framework. Shared primitives live in `src/index.css`;
  domain-specific styles sit beside their page/component.
- `src/data/rows.ts` is the **only** place database row shapes exist. Postgres
  is snake_case, the app is camelCase, and all mapping/normalisation happens
  there (numeric-as-string, `time` → `HH:MM`, jsonb validation).
- Derived values (`totalBuyIn`, `result`, `duration`, `hourly`) are **never**
  persisted — always computed from source fields.

### Source layout

```
src/
  config/legal.ts          legal version constants
  data/                    providers, contexts, row mappers, backup, retry helper
  lib/supabase.ts          Supabase client + shared error strings + DB timeout
  pages/                   one file per route (+ its CSS)
  types/                   session.ts, player.ts, auth.ts
  utils/                   format.ts, sessionCalculations.ts, statistics.ts
supabase/
  migrations/              legal_acceptances migration
  functions/delete-account native account deletion Edge Function
ios/                       generated Capacitor iOS project (committed)
```

### Routes

`/` `/sessions` `/sessions/new` `/sessions/:sessionId`
`/sessions/:sessionId/edit` `/players` `/players/new` `/players/:playerId`
`/players/:playerId/edit` `/statistics` `/statistics/month/:year/:month`
`/settings` `/settings/privacy` `/settings/terms` `/reset-password`

All routes sit inside `AppLayout`. **There are no route guards** — only Home and
the Settings → Account panel react to auth state.

### Two hard architectural rules

1. **`Session.players` is a free-text `string[]`.** It has no relationship to
   Player profile rows. Renaming or deleting a Player must never touch a
   Session. Statistics player filtering derives options from `Session.players`
   only (normalised `trim().toLowerCase()` for matching, original strings never
   rewritten).
2. **Currencies are never combined.** Every total, hourly figure and chart is
   bucketed per currency. No conversion, no exchange rates. Hourly is
   `sum(results) / sum(hours)` over sessions having *both*, never an average of
   per-session rates.

---

## 3. Deployment

- Push to `main` → Vercel production deploy (GitHub connected).
- Do not run manual `vercel deploy` unless asked.
- `vercel.json`: `framework: vite`, `outputDirectory: dist`, and a
  `/(.*)` → `/index.html` rewrite for SPA deep links. Filesystem is checked
  before rewrites, so static assets are not shadowed.
- Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, set in the
  Vercel project and in local `.env.local` (git-ignored). Publishable/anon key
  only — anything `VITE_`-prefixed is public in the bundle.
- **No service-role key exists anywhere in the frontend, repo, or Vite env.**

Commands: `npm run dev`, `npm run build` (`tsc -b && vite build`),
`npm run lint`, `npm run preview`, `npm run cap:sync`, `npm run ios:prepare`.

---

## 4. Supabase architecture

Project ref: `qydjqhfbuzldclpngxkd`. The local project **is linked** to that
ref (`supabase/.temp/linked-project.json`).

**Backend is deployed and verified:**

- `legal_acceptances` migration was executed manually in the Supabase SQL
  Editor; the table exists in the project
- foreign-key `ON DELETE CASCADE` rules on the relevant tables were checked
  manually in Supabase and confirmed
- `delete-account` Edge Function deployed via
  `supabase functions deploy delete-account`
  (CLI: `Deployed Functions on project qydjqhfbuzldclpngxkd: delete-account`)

### Tables (all RLS-enabled, all scoped by `user_id = auth.uid()`)

| Table | Notes |
|---|---|
| `sessions` | nullable date/time/money columns; `additional_buy_ins` jsonb; `players` text[]; `attachments` text[] |
| `players` | `name`, `tags` text[], timestamps |
| `player_notes` | `player_id` → `players.id` **ON DELETE CASCADE**; `sort_order` int |
| `legal_acceptances` | append-only consent record (see §6) |
| `user_preferences` | one row per user; `custom_currencies` text[] (see §14a). **Migration written, NOT yet applied to the Supabase project — see §14a.** |

- Every query also carries an explicit `.eq('user_id', userId)` so ownership
  intent is visible in code, with RLS as the real boundary.
- Inserts take `user_id` from the authenticated session, never from input.
- Update payload types are `Omit<Insert, 'user_id'>` so ownership cannot be
  changed by an update — enforced at the type level.
- Nothing is queried while signed out.

### Client

`src/lib/supabase.ts` creates one browser client with `db: { timeout: 12_000 }`.
Auth flow type is the library default (`implicit`), so recovery links arrive as
URL-hash tokens.

---

## 5. Auth status — complete

Implemented in `src/data/AuthProvider.tsx` / `authContext.ts`:

- signup (email/password), login, logout
- session persistence across reloads and app restarts
- password reset by email (`resetPasswordForEmail` → `/reset-password` →
  `updateUser({ password })`), redirect built from `window.location.origin`
- `initializing` flag plus a 15s init backstop so auth can never latch on
  "Loading…"
- `sessionEpoch` counter, incremented on `TOKEN_REFRESHED`, which data providers
  watch so a refreshed token recovers a stale-session data failure
- Supabase errors mapped to short safe messages; raw errors only to the dev
  console

Confirm Email is **disabled** in the Supabase project, so signup yields an
immediate session.

---

## 6. Legal status — complete and deployed

- Full **Privacy Policy** (`/settings/privacy`, effective **September 21,
  2026**) and **Terms of Use** (`/settings/terms`, effective **August 31,
  2026**), operator "Ivan Istomin, an individual", contact
  `ivanistomin@hotmail.com`.
- Both readable **while signed out** (no route guards) — required because the
  signup form links to them.
- Versions live only in `src/config/legal.ts`: `TERMS_VERSION = '2026-08-31'`,
  `PRIVACY_VERSION = '2026-09-21'` (bumped from `2026-08-31` for the Vercel
  Web Analytics disclosure, §12 issue #4). The two documents can now carry
  different effective dates/versions, so `LEGAL_EFFECTIVE_DATE` was split into
  `TERMS_EFFECTIVE_DATE` and `PRIVACY_EFFECTIVE_DATE`.
- Signup shows one required, unchecked checkbox: *"I agree to the Terms of Use
  and acknowledge the Privacy Policy."* with both phrases linking out in a new
  tab. Signup is blocked until ticked. **Login is unaffected.**
- `register()` sends `terms_version` + `privacy_version` as signup metadata. A
  `SECURITY DEFINER` trigger on `auth.users`
  (`public.record_legal_acceptance`, `search_path = ''`) copies them into
  `public.legal_acceptances` using `new.id`. **`accepted_at` is always `now()`
  from the database** — no client timestamp is trusted.
- RLS: select-own only; insert/update/delete have no policy *and* are revoked
  from `anon`/`authenticated`, so consent history is client-immutable.
- Unique on `(user_id, terms_version, privacy_version)` — no duplicates, future
  versions can still be added as new rows.
- **Existing dev/test users have no acceptance rows and are deliberately not
  gated.** There is no forced re-consent flow.

Migration: `supabase/migrations/20260831000000_legal_acceptances.sql` —
**executed in Supabase; the `legal_acceptances` table exists.**

---

## 7. Account deletion — complete and deployed

`supabase/functions/delete-account/index.ts` (Deno Edge Function):

- requires `Authorization: Bearer <token>`; verifies it via
  `admin.auth.getUser(token)`
- takes the user id **only** from the verified result, never from the request
  body, then calls `auth.admin.deleteUser(id)` — a client cannot target another
  account
- service-role key read from `Deno.env` only; never returned or logged
- CORS limited to localhost, the production origin, and `*.vercel.app`
- `verify_jwt = true` in `supabase/config.toml` adds a gateway check

Frontend: Settings → Account → `Delete account` → confirmation sheet
(`DeleteAccountDialog`) → `deleteAccount()` in `AuthProvider` invokes the
function with the current session. On success it signs out, clears
`easy-poker-ledger.lastBackupAt`, and returns to logged-out Home; Sessions and
Players self-clear when `currentUser` becomes null. On failure the session is
left intact with a generic message.

Deleting the auth user cascades to `sessions`, `players`, `player_notes` and
`legal_acceptances`. **The `ON DELETE CASCADE` rules were checked manually in
Supabase and confirmed.**

The function is **deployed**:
`supabase functions deploy delete-account` →
`Deployed Functions on project qydjqhfbuzldclpngxkd: delete-account`.

---

## 8. Backup / restore status — complete

`src/data/backup.ts`. Versioned JSON:

```json
{ "format": "easy-poker-ledger-backup", "version": 1,
  "exportedAt": "ISO", "data": { "sessions": [], "players": [], "playerNotes": [] } }
```

- Built from app domain models, which structurally cannot contain `user_id`,
  email, or tokens.
- Export reads fresh from Supabase (not provider state) so a failed load can
  never produce a silently empty backup. Filename
  `easy-poker-ledger-backup-YYYY-MM-DD.json` from the local calendar date.
- `Last backup` timestamp is device-local `localStorage`
  (`easy-poker-ledger.lastBackupAt`), never synced, never changed by import.
- Import **replaces**, never merges. Full validation happens before anything is
  deleted: format/version, UUID ids, date `YYYY-MM-DD`, times `HH:MM(:SS)`,
  finite numbers, string arrays, integer `sortOrder`, duplicate-id rejection,
  and every note's `playerId` must exist in the same backup. Any currency string
  is accepted (forward-compatible). Empty backups are valid.
- Restore order: delete `player_notes` → `sessions` → `players`, then insert
  `players` → `sessions` → `player_notes`, chunked at 250. Ids are preserved so
  note→player links survive; `user_id` always comes from the session.
- Both providers refetch afterwards.

---

## 9. PWA and data-loading reliability — complete

### PWA

- `generateSW` + `registerType: 'autoUpdate'`; registration is explicit in
  `src/main.tsx` via `virtual:pwa-register` (`injectRegister: null`).
- App-shell-only precache (9 entries). **No `runtimeCaching` at all**, so no
  Supabase Auth/REST response, token, or private row can ever be cached.
- `onNeedReload` triggers exactly one `location.reload()` per page lifetime when
  an updated worker activates; `onRegisteredSW` calls `registration.update()` on
  `visibilitychange` and `online` — this is what fixed installed iOS PWAs
  sticking on an old build. No reinstall needed, no reload loops.
- Manifest: name "Easy Poker Ledger", short name "Poker Ledger",
  `standalone`, theme/background `#0b3b2c`, 192/512 + maskable 512 icons.

### Reliability

`src/data/loadWithRetry.ts` + generation guards in both providers:

- 12s deadline per attempt (`DB_TIMEOUT_MS`), enforced both by `db.timeout` and
  a provider-level `Promise.race`. The second matters because a PostgREST
  request first awaits `auth.getSession()`, so a stall during token resolution
  would otherwise never settle.
- 3 attempts (`MAX_ATTEMPTS`), backoff `[500, 1500]` ms.
- Recovery on `online` / `visibilitychange`, registered **only while in an
  error state**, so healthy sessions never refetch on visibility changes.
- `sessionEpoch` change (token refresh) triggers a reload.
- A monotonic `generation` ref per provider: stale/superseded responses can
  never overwrite newer state or a signed-out state, and only the newest load
  owns the `fetching` flag.
- On final failure: `Could not load your data.` + `Retry` via
  `components/LoadError.tsx`, wired into Home, Sessions, Session Details, Edit
  Session, Players, Player Details, Edit Player, Statistics, Month Statistics.
  Loading / loaded-empty / failed are now distinct states everywhere.

---

## 10. Capacitor / iOS status — scaffolded only

- Capacitor 8.5.1 (`@capacitor/core`, `@capacitor/ios` in deps;
  `@capacitor/cli` in devDeps). No other plugins.
- `capacitor.config.ts`: appId `com.easypokerledger.app`, appName
  "Easy Poker Ledger", webDir `dist`. **No `server.url`** — the native app
  bundles local `dist` assets, independent of the Vercel deployment.
- `ios/` generated and committed. Capacitor 8 uses **Swift Package Manager**,
  not CocoaPods, which is why `cap add/sync ios` works on Windows without
  Xcode. Capacitor's own `ios/.gitignore` excludes `App/App/public`, generated
  configs, `build`, `DerivedData`, `xcuserdata`.
- Workflow: `npm run build` then `npx cap sync ios` (or `npm run ios:prepare`).
- App icon replaced with Easy Poker Ledger artwork: single 1024×1024 universal
  entry, 24-bit RGB, no alpha.
- **No iOS binary has ever been built.** That needs macOS + Xcode, an Apple
  Developer account, the bundle ID registered, and signing set up (no
  `DEVELOPMENT_TEAM` is configured).

---

## 11. Vercel Analytics — implemented

`@vercel/analytics@2.0.1`, `<Analytics />` from `@vercel/analytics/react`
rendered once in `src/App.tsx` beside `<ScrollToTop />`, inside
`BrowserRouter`. Web page views only. No other analytics provider, no custom
events, no user identifiers sent.

Web Analytics must be enabled for the project in the Vercel dashboard before
data appears.

---

## 12. Known issues / unresolved technical items

Ordered roughly by importance.

> Supabase backend deployment, the `legal_acceptances` table, and the
> `ON DELETE CASCADE` rules were previously listed here. All three are now
> **confirmed complete** — see §4, §6 and §7.

1. **Password reset is broken inside the Capacitor app.** `redirectTo` uses
   `window.location.origin`, which is `capacitor://localhost` natively — not a
   valid Supabase redirect URL. Needs a deep link / custom scheme before the
   native app ships. Works fine on web.
2. **Backup restore is not atomic.** Delete-then-insert from the client. If an
   insert fails after the deletes, the account is left empty and the only copy
   is the imported file. The UI says so explicitly. A
   `restore_backup(payload jsonb)` Postgres function would fix it properly.
3. **Supabase redirect URLs must be allow-listed** for password reset:
   `http://localhost:5173/reset-password`,
   `https://easy-poker-ledger.vercel.app/reset-password`, and
   `https://*.vercel.app/reset-password` for previews. Not yet verified.
4. ~~**Privacy wording does not mention Vercel Analytics.**~~ **Resolved
   locally on 2026-09-21.** Added `§2.7 Web Analytics` to the Privacy Policy,
   covering: Vercel Web Analytics is used to understand usage and improve the
   Service; may include pages viewed, referral source, country, device type,
   OS, and browser; is designed to operate without cookies to identify
   visitors and is not used for cross-site advertising tracking; Vercel may
   separately process technical information (IP address, device/network) as
   part of hosting; the data is not used for advertising and is not sold. The
   Vercel entry in `§6 Service Providers` now cross-references it.
   `PRIVACY_VERSION` bumped `2026-08-31` → `2026-09-21` in
   `src/config/legal.ts`; `TERMS_VERSION` unchanged since Terms text did not
   change. Effective dates are now tracked separately per document
   (`TERMS_EFFECTIVE_DATE`, `PRIVACY_EFFECTIVE_DATE`) since they can diverge.
   **Not yet deployed to production** — no re-consent flow was added (none
   exists yet); existing users are unaffected and not blocked, matching
   current behavior for `legal_acceptances`.
5. **Licensing / IP audit not done.** No `LICENSE` file exists. Third-party and
   open-source dependency licences have never been reviewed or attributed, and
   the Terms assert ownership of original materials without a corresponding
   notices file. Needed before public release, and before any App Store
   submission.
6. **Native build, signing and store work not started.** No Apple Developer
   account, bundle ID not registered, no `DEVELOPMENT_TEAM` in the Xcode
   project, no certificate or provisioning profile, no CI runner. No iOS binary
   has ever been produced. Also unresolved: whether to ship native at all versus
   staying PWA-only.
7. **No automated tests at all.** Verification to date has been throwaway
   harnesses (row mappers, backup validation, retry/deadline logic) plus build
   and lint. A real suite around `statistics.ts`, `backup.ts` validation and
   `rows.ts` would be the highest-value addition.
8. **Bundle size.** ~556 kB raw / ~155 kB gzipped, past Vite's 500 kB warning.
   `@supabase/supabase-js` dominates. No route-level code splitting yet; this is
   the main first-load lever for a phone-installed app.
9. **Service workers do not run in the Capacitor iOS webview** (custom
   `capacitor://` scheme). Registration fails silently and is swallowed, so
   nothing breaks, but PWA auto-update is inert natively — native updates come
   from the App Store. Offline still works because assets are bundled.
10. **Vercel Analytics does not report from the native app** —
    `/_vercel/insights` does not exist under `capacitor://localhost`. Harmless
    404.
11. ~~**iOS splash screens are still Capacitor defaults.**~~ **Resolved
    locally on 2026-09-24, not yet runtime-tested.** All three
    `Assets.xcassets/Splash.imageset/splash-2732x2732*.png` files (previously
    byte-identical copies of the default Capacitor logo-on-white artwork) were
    regenerated: a 2732×2732 canvas filled with the app's dark green
    (`#0b3b2c`, matching `--color-table`/the PWA theme color) with the
    existing 1024×1024 `AppIcon-512@2x.png` app icon composited centered at
    native resolution (no scaling, no distortion). `Contents.json` and the
    three filenames are unchanged. `LaunchScreen.storyboard`'s root image
    view's `backgroundColor` was changed from the default
    `systemBackgroundColor` (white) to the same `#0b3b2c`; its
    `contentMode="scaleAspectFill"` was kept as-is. No new Capacitor plugin
    was added — the storyboard remains the only launch-screen mechanism.
    **Not yet verified in an actual iOS build/simulator** (no macOS/Xcode
    available in this environment) — `npm run lint`, `npm run build`, and
    `npx cap sync ios` all pass, and the generated PNGs were round-trip
    decoded and pixel-checked, but real-device rendering across iPhone screen
    sizes (safe areas, aspect-fill cropping behavior) has not been visually
    confirmed on-device.
12. **iOS app icon is a 2× upscale** from `public/pwa-512x512.png`. The original
    1254×1254 master is no longer in the repo. Slightly soft; regenerate from a
    ≥1024 master if one is recovered.
13. **`supabase/.temp/` is committed.** Local CLI state (project ref, pooler URL,
    component versions). No credentials — the pooler URL carries no password —
    but it should be git-ignored.
14. **Dead files:** `src/data/mockSessions.ts` and `src/data/mockPlayers.ts` are
    unreferenced (tree-shaken out of the bundle). Kept as sample data; safe to
    delete.
15. `npm audit` shows 4 findings (3 moderate, 1 high), **all dev-only** —
    `npm audit --omit=dev` reports 0.
16. **Minor:** a flat all-zero cumulative chart pads its domain to ±1, so axis
    labels read `-1`/`1`. Cosmetic.

---

## 13. Planned next iteration

The Supabase backend is deployed, so the next iteration is feature and
hardening work rather than deployment.

1. **Deploy the `user_preferences` migration** — see §14a. Currency expansion
   is otherwise code-complete but non-functional in production until this runs.
2. End-to-end verification on production: signup writes a `legal_acceptances`
   row with a server `accepted_at`, account deletion removes the auth user and
   all owned rows, password reset completes (needs redirect URLs allow-listed,
   issue #3).
3. ~~Privacy wording review for Vercel Analytics (issue #4)~~ done locally,
   not yet deployed — see issue #4. A licensing/IP audit (issue #5) remains.
4. Tests around statistics, backup validation and row mapping.
5. Route-level code splitting to cut first-load size.
6. Native iOS follow-through: deep link for password reset, ~~splash
   assets~~ (done locally, needs on-device verification), signing, first
   TestFlight build.

Deliberately **not** planned now: monetization or Pro gating, attachments /
Supabase Storage, Realtime, offline write cache, forced re-consent flow,
currency conversion.

---

## 14. Currency expansion — implemented locally, Supabase migration NOT deployed

Replaces the old 3-code hardcoded list (`THB`, `USD`, `RUB`) with a 10-code
built-in list plus per-user custom currencies synced through Supabase.

**Code is complete and builds/lints clean. The Supabase side (§14a) has not
been applied to the project yet — do not treat custom currencies as usable in
production until that migration is run.**

### Built-ins

`CURRENCIES` in `src/types/session.ts`, in display order, not deletable:

`USD`, `EUR`, `GBP`, `CNY`, `THB`, `RUB`, `BRL`, `MXN`, `CAD`, `AUD`.

### Custom currencies

- exactly 3 Latin letters, normalized to uppercase on entry
- rejects wrong length, digits, spaces, symbols; rejects a duplicate of a
  built-in or of an existing custom currency (case-insensitive)
- validation lives in `src/utils/currency.ts`
  (`validateNewCustomCurrency`, `sanitizeCustomCurrencies`,
  `currencyPickerOptions`)
- added via `+ Add currency` next to the session currency picker
  (`SessionForm`, auto-selects the new code) or from Settings → Currencies
  (`SettingsPage`, no auto-select); both use `AddCurrencyDialog`
- removed only from Settings → Currencies; removing one never touches
  session data — a session already using it keeps displaying/editing it
  (`currencyPickerOptions` appends the session's own historical currency to
  the picker if it is not in the built-in/custom list)

### Type model

`CurrencyCode` (in `src/types/session.ts`) changed from a union of the 3 old
literals to a plain `string`, since custom codes are dynamic per account. A
Session's stored `currency` is unaffected in shape — still `string | null`.

### Statistics

No changes were needed. `src/utils/statistics.ts` already treated currency as
an opaque string (`deriveCurrencies` = built-ins ∪ session currencies); custom
and historical codes flow through the same path as before with no special
casing.

### Application data flow

New `PreferencesProvider` (`src/data/PreferencesProvider.tsx` +
`preferencesContext.ts`), same shape as `SessionsProvider`/`PlayersProvider`:
loads after auth, clears on logout/user change, generation-guarded against
stale responses, retries on reconnect/foreground. `addCustomCurrency` /
`removeCustomCurrency` persist to Supabase first and only then update local
state; a failed persist surfaces `Could not save your change. Please try
again.` and leaves the list unchanged. Registered in `main.tsx` alongside the
other providers. Sessions and Players still import nothing from this module.

### Backup format

Bumped to **version 2** (`BACKUP_VERSION` in `src/data/backup.ts`), adding
`data.preferences.customCurrencies`. Version 1 files still import — a missing
`data.preferences` reads as `{ customCurrencies: [] }`. Imported currency
codes are sanitized (validated, uppercased, deduplicated, built-in duplicates
dropped) rather than failing the whole restore over a bad preferences entry.
Restore upserts the single `user_preferences` row rather than delete-then-insert,
since it replaces one row's array field directly.

## 14a. Required manual Supabase step (NOT yet done)

Migration file `supabase/migrations/20260920000000_user_preferences.sql` creates
`public.user_preferences` (one row per user, `custom_currencies text[]`,
`user_id` FK `ON DELETE CASCADE` to `auth.users`) with RLS: authenticated users
may select/insert/update only their own row; no delete policy (the row is only
ever removed by the cascade). **This has not been run against the Supabase
project yet** — until it is, `PreferencesProvider` will fail to load/save
(surfacing as `Could not load your data.` / `Could not save your change.`) for
any user who tries to use custom currencies. Built-in currencies and existing
sessions are unaffected either way.

**Next step:** review the migration, then run it in the Supabase SQL Editor
(or `supabase db push`) against project `qydjqhfbuzldclpngxkd`, the same way
the `legal_acceptances` migration was applied in §6.

---

## 15. Pre-public-release checklist

**Blocking**

- [x] `legal_acceptances` migration executed in Supabase; table exists
- [x] FK `ON DELETE CASCADE` rules checked manually in Supabase and confirmed
- [x] `delete-account` Edge Function deployed to project `qydjqhfbuzldclpngxkd`
- [ ] Verify on production that a real signup writes a `legal_acceptances` row
      with a server-generated `accepted_at`
- [ ] End-to-end test that account deletion removes the auth user *and* all
      owned rows
- [ ] Supabase Auth redirect URLs allow-listed; test password reset on
      production
- [ ] Confirm RLS cross-user isolation with two real accounts on every table
- [ ] Re-confirm no `service_role`/secret key in the repo, bundle, or Vite env
- [ ] Legal pages load while signed out on production
- [x] Privacy wording reviewed for Vercel Analytics page-view collection —
      `§2.7 Web Analytics` added locally (§12 issue #4); **deploy pending**
- [ ] Licensing / IP audit: add a `LICENSE`, review dependency licences, add
      third-party notices
- [ ] Decide how existing dev/test accounts are handled (delete them, or accept
      that they have no consent record)

**Quality**

- [ ] Real device pass on installed iOS PWA: cold start, offline, update
      propagation, safe areas
- [ ] Verify backup export/import round-trip on a real account
- [ ] Test suite for statistics, backup validation, row mapping
- [ ] Reduce first-load bundle
- [x] Currency expansion implemented and building/lint-clean (§14)
- [ ] `user_preferences` migration deployed to Supabase (§14a) and custom
      currencies verified end-to-end in production

**Native / store (only if shipping native)**

- [ ] Deep link for password reset under `capacitor://`
- [x] Replace iOS splash assets with Easy Poker Ledger branding (§12 issue
      #11) — done locally, not yet runtime-tested on-device
- [ ] Regenerate iOS app icon from a ≥1024 master if found (§12 issue #12;
      unrelated to the splash screen, still open)
- [ ] Apple Developer account, bundle ID registered, signing certificate and
      provisioning profile, `DEVELOPMENT_TEAM` set
- [ ] First macOS/CI build and TestFlight submission

**Housekeeping**

- [ ] Git-ignore `supabase/.temp/`
- [ ] Delete the unused mock data files
- [ ] Enable Vercel Web Analytics in the dashboard
- [ ] Decide native-vs-PWA distribution before investing in signing

---

## 16. Immediate next step

**Review and deploy `supabase/migrations/20260920000000_user_preferences.sql`**
(§14a) — the currency expansion in §14 is implemented, builds and lints clean,
but custom currencies cannot actually persist until this migration is applied
to project `qydjqhfbuzldclpngxkd`, the same way `legal_acceptances` was in §6.
Built-in currencies work regardless, since they need no table.

Worth doing alongside it: one end-to-end pass on production (signup writes a
`legal_acceptances` row, account deletion removes everything, password reset
works once redirect URLs are allow-listed) — and deploying the current
codebase so the updated Privacy Policy (issue #4, `PRIVACY_VERSION` now
`2026-09-21`) actually goes live. No re-consent flow was added, so existing
users are unaffected either way; only new signups will record acceptance of
the new privacy version once deployed.
