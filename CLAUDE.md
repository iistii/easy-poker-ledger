# Easy Poker Ledger — Project Context

## Stack

- React
- TypeScript
- Vite
- React Router
- Supabase
  - Auth
  - Postgres database
- Vercel deployment
- PWA via vite-plugin-pwa

## Deployment

Development:
- local project in VS Code
- use `npm.cmd` commands on Windows when needed

Git:
- branch: `main`
- private GitHub repository
- GitHub is connected to Vercel

Deployment:
- push to `main` triggers production deployment in Vercel
- do not use manual Vercel deploy unless specifically requested

Production URL:
- https://easy-poker-ledger.vercel.app

## Authentication

Auth is handled by Supabase.

Main files:
- `src/data/AuthProvider.tsx`
- `src/data/authContext.ts`
- `src/lib/supabase.ts`

Existing auth features:
- signup
- login
- logout
- session persistence
- password reset by email

Do not replace the existing auth architecture unless explicitly requested.

## Sessions

Main provider:
- `src/data/SessionsProvider.tsx`
- `src/data/sessionsContext.ts`

Session model:
- `src/types/session.ts`

Sessions are stored in Supabase.

Important:
- every user sees only their own data
- RLS is enabled
- `Session.players` is a free-text string array
- Session players are NOT linked to Player profile entities

## Players

Main provider:
- `src/data/PlayersProvider.tsx`
- `src/data/playersContext.ts`

Player model:
- `src/types/player.ts`

Player and PlayerNote are independent notebook entities.

Important:
- Player profiles are NOT linked to `Session.players`
- deleting or renaming a Player must not modify Sessions
- PlayerNotes belong to Player profiles

## Statistics

Statistics are derived from Sessions.

Main logic:
- `src/utils/statistics.ts`
- statistics pages/components under `src/pages` and `src/components`

Important:
- never combine different currencies
- hourly aggregate must be:
  `sum(results) / sum(hours)`
  for the same eligible sessions
- do not average per-session hourly values
- player filtering in Statistics uses `Session.players`, not Player profiles

## Backup

Backup/restore is implemented.

Backup contains:
- Sessions
- Players
- PlayerNotes

Format:
- versioned JSON

Restore behavior:
- replace existing data
- not merge

Important:
- `user_id` must never be trusted from backup files
- restored records belong to the authenticated user
- restore is currently client-side and NOT fully atomic

## PWA

PWA is configured using:
- `vite-plugin-pwa`

Important:
- Supabase responses are not runtime-cached
- service worker caches only the app shell/static assets
- Supabase remains the network source of truth

Update behavior:
- registration happens in `src/main.tsx` via `virtual:pwa-register`
- the app checks for a new service worker when it becomes visible or regains network
- when an updated worker activates, the app reloads once onto the new frontend version
- reinstalling the PWA is not required

## Versioning

`package.json` `version` is the single source of truth.

- injected at build time as `__APP_VERSION__` (see `vite.config.ts`)
- Settings displays it automatically
- bump only `package.json` for a new release

## Data loading reliability

Supabase-backed loading in SessionsProvider and PlayersProvider is hardened
against cold-start and transient network failures.

Current behavior:
- every load attempt has a deadline, so it can never hang indefinitely
- failed attempts retry a bounded number of times with short backoff
- a failed load retries automatically when the network returns or the app comes
  back to the foreground
- a Supabase token refresh reloads data, so a stale-session failure recovers
- superseded/stale responses can never overwrite newer state or a signed-out state
- after retries are exhausted the UI shows `Could not load your data.` with a
  `Retry` action instead of loading forever or showing empty data

## UI / Product rules

Mobile-first.

Current main navigation:
- Home
- Sessions
- Players
- Stats
- Settings

Do not redesign the app unless explicitly requested.

Visual direction:
- dark green poker-table-inspired UI
- clean, minimal
- no casino clichés
- no unnecessary animation
- no gradients unless explicitly requested

## Current product direction

Free core:
- Sessions
- Players / notes
- basic Statistics
- filters
- backup/restore
- cloud sync

Potential future Pro features:
- advanced statistics
- additional visualizations
- reports/shareable statistics images
- custom tags
- range builder/library
- attachments/photos

Do not implement monetization or Pro gating unless explicitly requested.

## Working style

Before changing code:
- inspect only the files relevant to the requested change
- do not re-audit the entire project unless necessary

When implementing:
- prefer the smallest robust change
- preserve existing architecture
- avoid unnecessary dependencies
- avoid unrelated refactors
- do not change Supabase schema unless explicitly required

After implementation:
- run relevant TypeScript/lint checks
- run production build
- fix introduced errors

Reporting:
- keep the final report concise
- list files changed
- summarize important decisions
- mention unresolved risks
- do not produce long explanations of code that was not changed