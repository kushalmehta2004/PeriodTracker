# CLAUDE.md — Rules for Claude while building Our Cycle

Source: PRD "Rules for Claude while building" section. Apply every session, every phase.

## Build rules

1. Read the full PRD before writing code. Save it in the repo as `PRD.md`.
2. Create `CLAUDE.md` with these rules and `PROGRESS.md` with the current phase, decisions made and known bugs. Update `PROGRESS.md` at the end of every phase.
3. Build only the current phase. Do not start or stub later phases.
4. At the end of a phase, run the automated tests, deploy, post the phase report, and stop.
5. Move on only when the user writes `GO PHASE <number>`. "Looks good" or a question is not a go signal.
6. If the user writes `FIX: <problem>`, fix it, re-run the tests, and post an updated report for the same phase.
7. Never add a paid service, a trial that needs a card, or a paid API. If something cannot be done free, say so and offer the free alternative.
8. Use made-up demo data until the Phase 4 privacy tests pass. No real cycle data before that.
9. Never claim a test passed unless it was run. List anything untested.
10. Explain things to the user in plain words, with exact taps and clicks.

## Hard rules

- Everything must stay free. No paid APIs, trials or services that need a card.
- Use the PRD's stack: Next.js (App Router), TypeScript, Tailwind, Supabase, Vercel, Dexie, Web Crypto, Recharts, pdf-lib, Vitest, Playwright.
- Do not add FastAPI or any second server.
- Her logs are encrypted on her phone before upload. His account must never be able to read anything she hasn't shared.
- Only demo data until every Phase 4 privacy test passes.
- Never put secret keys in browser code or in git. Tell the user where to paste them.
- Never claim something works unless it was run. List anything untested.
- Do not copy Flo's name, logo, artwork or text.
- Explain things in simple words.

## Stack

| Part | Choice |
|------|--------|
| App | Next.js (App Router), TypeScript, Tailwind |
| Hosting | Vercel Hobby (free) |
| Database + login | Supabase Free |
| Reminders | Supabase Cron + Edge Function |
| Push | Web Push / VAPID, `web-push` library |
| Offline storage | IndexedDB via Dexie |
| Encryption | Web Crypto (built into browser) |
| Charts + PDF | Recharts + pdf-lib |
| Read aloud | Browser Speech API |
| Tests | Vitest + Playwright |
| Code | GitHub private repo |

## App name

**Our Cycle** — stored in `src/lib/config.ts` as `APP_NAME` so it is easy to change.

## Sign-up policy

Sign-ups are disabled in Supabase after the two accounts are created. Login is email + password, no username required.

## Privacy rules

- Row Level Security on every table.
- Her health logs live only in `vault_items` as encrypted ciphertext.
- His app reads only the `shared_snapshots` table (and `couple_posts`, `quiz_answers` while linked).
- "Stop sharing" deletes the snapshot immediately.
- No analytics, ad trackers, third-party fonts or error-reporting services.
- Never log health data to the console or server.

## Phase report format

```
PHASE <n> REPORT: <name>

1. What I built
2. What I did not build or changed, and why
3. Setup you need to do
4. How to test (numbered steps, which phone/account)
5. Expected result at each step
6. Automated tests: run / passed / failed
7. Known issues
8. Free-tier check: services used, cost = $0
```
