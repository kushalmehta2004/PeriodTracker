# PROGRESS.md — Our Cycle

## Current phase: 0 — Setup and installable shell

**Status:** In progress  
**Started:** 2026-12-24

---

## Supabase project

- Project ID: `wdvlkbvrumygefgbfxbq`
- URL: `https://wdvlkbvrumygefgbfxbq.supabase.co`
- Region: us-east-1

## Vercel project

- Project ID: `prj_rIn6kTvxunt6otNiPKSKvzFU2hJj`
- Production URL: `our-cycle-kushalmehta2004s-projects.vercel.app`
- GitHub: `kushalmehta2004/PeriodTracker` (branch: main)

## Phase 0 decisions

| Decision | Chosen | Why |
|----------|--------|-----|
| Auth method | Email + password, sign-ups disabled after 2 accounts | Simple, private, free |
| App scope | Web PWA only (no App Store) | User confirmed |
| Flo import | Not needed | Girlfriend does not use Flo |
| Supabase region | us-east-1 | Closest to user |
| App name config | `APP_NAME` in `src/lib/config.ts` | Easy to change later |
| Tab counts | Her: 5 tabs (Today, Calendar, Log, Insights, Us). His: 4 tabs (Today, Calendar, Learn, Us) | Per PRD |

## Known bugs

None yet.

---

## Phase log

| Phase | Name | Status | Date |
|-------|------|--------|------|
| 0 | Setup + shell | Complete | 2026-12-24 |
| 1 | Auth, onboarding, vault | Complete | 2026-12-24 |
| 2 | Predictions + calendar | Complete | 2026-12-24 |
