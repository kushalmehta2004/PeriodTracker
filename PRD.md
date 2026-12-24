# PRD: Private cycle tracker for two

Dec 24, 2026 · @Kushal

## Rules for Claude while building

Build one phase at a time, then stop and wait for a written go signal. These rules apply to every session.

1. Read this whole PRD before writing code. Save it in the repo as `PRD.md`.
2. Create `CLAUDE.md` with these rules and `PROGRESS.md` with the current phase, decisions made and known bugs. Update `PROGRESS.md` at the end of every phase.
3. Build only the current phase. Do not start or stub later phases.
4. At the end of a phase, run the automated tests, deploy, post the phase report below, and stop.
5. Move on only when the user writes `GO PHASE <number>`. “Looks good” or a question is not a go signal.
6. If the user writes `FIX: <problem>`, fix it, re-run the tests, and post an updated report for the same phase.
7. Never add a paid service, a trial that needs a card, or a paid API. If something cannot be done free, say so and offer the free alternative.
8. Use made-up demo data until the Phase 4 privacy tests pass. No real cycle data before that.
9. Never claim a test passed unless it was run. List anything untested.
10. Explain things to the user in plain words, with exact taps and clicks.

### Phase report format

```markdown
PHASE <n> REPORT: <name>

1. What I built: each feature, one plain sentence each
2. What I did not build or changed from the PRD, and why
3. Setup you need to do: exact steps, if any
4. How to test: numbered steps, saying which phone or account to use
5. Expected result: what you should see after each step
6. Automated tests: number run, passed, failed
7. Known issues
8. Free-tier check: services used and confirmation the cost is $0

Reply GO PHASE <n+1> to continue, or FIX: <problem>.
```

### First message to paste into Claude

```markdown
Read PRD.md fully. Follow "Rules for Claude while building" exactly.
Tell me in 10 lines or fewer what you understood and list anything I must
set up first. Then build Phase 0 only, post the phase report, and stop.
```

## Product summary

A private web app, installed on two phones, that does what Flo does, including its paid features, for one couple at $0 a month. She tracks her cycle. He gets his own profile showing only what she chooses to share.

| Profile | Who | What they do |
| --- | --- | --- |
| Tracker | Girlfriend | Logs periods and symptoms, sees predictions and insights, controls all sharing |
| Partner | Boyfriend | Sees the shared cycle view, gets support tips and alerts, sends notes |

### Goals

- Match Flo’s cycle tracking, Premium insights and partner mode.
- Logging a normal day takes under 20 seconds.
- The app works on iPhone and Android, and logging works offline.
- She can stop sharing in one tap, and it takes effect immediately.
- Leave a clean place to add custom features later (Phase 11).

### Not in scope

- App Store or Play Store release, public sign-ups, payments or ads.
- Copying Flo’s name, logo, artwork, mascot, article text or exact screens. Match the features and flow with an original look and original writing.
- Medical diagnosis, or use as birth control.
- Paid AI. Assistant features use written decision trees.

The working name is **Our Cycle**. Keep it in one config value so it is easy to change.

## Flo features and what we build

Almost everything in Flo can be rebuilt free. The exceptions are clinician services, expert videos and native phone integrations. The free and Premium split follows [Flo’s comparison page](https://flo.health/flo-premium); other rows come from [Flo’s App Store page](https://apps.apple.com/us/app/flo-period-pregnancy-tracker/id1038369065) and [Healthline’s review](https://www.healthline.com/health/flo-period-tracker).

| Flo feature | In Flo | Our version | Phase |
| --- | --- | --- | --- |
| Onboarding: birth year, goal, birth control | Free | Same, every question skippable | 1 |
| Anonymous Mode | Free | Not needed: no analytics, and logs are encrypted | 1 |
| Period and ovulation predictions | Free | Same, always shown with a likely range | 2 |
| Calendar and cycle history | Free | Same | 2 |
| 70+ symptoms and moods | Free | Full list, plus custom tags | 3 |
| Temperature, LH test and discharge logs | Free | Same | 3 |
| Flo for Partners | Premium | Boyfriend profile with finer sharing controls | 4 |
| Cycle, pill and lifestyle reminders | Mixed | Push reminders on both phones | 5 |
| Cycle trends | Premium | Charts and averages | 6 |
| Symptom patterns and predictions | Premium | Same, worked out on her phone | 6 |
| Doctor’s report | Premium | PDF report | 6 |
| Daily health stories | Premium | Original daily cards by phase | 7 |
| Article, video and audio library | Premium | Original articles, read aloud by the phone; no video | 7 |
| Guided journeys and courses | Premium | Short text courses | 7 |
| Couples quizzes and polls | Premium | Same | 7 |
| Secret Chats (public forum) | Free | Private couple space, since there are only two users | 7 |
| Health Assistant chatbot | Premium | Guided chat with written answer paths | 8 |
| Symptom Checker | Premium | “Worth asking a doctor about” checker, no diagnosis | 8 |
| Flori wellbeing battery | Unclear | Daily energy score with an original design | 8 |
| Trying-to-conceive mode | Free basics | Same | 9 |
| Detailed pregnancy tracking | Premium | Week-by-week mode | 9 |
| Perimenopause score and timeline | Unclear | Simple symptom score, off by default | 10 |
| Year in review | Unclear | Yearly recap | 10 |

### What a free web app cannot do

| Missing | Why | Closest free option |
| --- | --- | --- |
| Clinician care plans | Needs real clinicians | PDF report to take to her own doctor |
| Apple Watch app and iPhone widgets | Need a native app | Home Screen icon with a badge |
| Automatic Apple Health sync | Browsers cannot read it | Manual logging |

### What Flo’s partner sees

Flo’s partner gets [a view-only calendar and daily insights](https://help.flo.health/hc/en-us/articles/19872048333972-What-data-will-be-shared-with-my-partner). Pairing uses [a code made on the tracker’s phone](https://help.flo.health/hc/en-us/articles/19871976024596-How-do-I-set-up-Flo-for-Partners), and she can stop sharing at any time. We copy that model and add separate switches for each type of data.

## Tech stack at $0 a month

Build an installable web app (PWA) with Next.js and Supabase, hosted on Vercel. It needs no Mac, app store or Apple developer account, and Apple confirms [web push needs no developer membership](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers.md).

| Part | Choice | Free limit that matters |
| --- | --- | --- |
| App | Next.js (App Router), TypeScript, Tailwind | Open source |
| Hosting | [Vercel Hobby](https://vercel.com/docs/plans/hobby), free `vercel.app` address | 100 GB transfer a month, personal use only |
| Database and login | [Supabase Free](https://supabase.com/pricing.md) | 500 MB, 2 active projects |
| Reminder sender | [Supabase Cron and Edge Function](https://supabase.com/docs/guides/functions/schedule-functions) | 500,000 calls a month; every 5 minutes uses about 8,640 |
| Push | Web Push with VAPID keys, `web-push` library | Free, no push company |
| Offline storage | IndexedDB through Dexie | On the phone |
| Encryption | Web Crypto, built into the browser | Free |
| Charts and PDF | Recharts and pdf-lib, run on the phone | Open source |
| Read aloud | Browser speech | Built in |
| Tests | Vitest and Playwright | Open source |
| Code | GitHub private repo | Free |

Do not add FastAPI. Everything runs in Next.js, the phone or Supabase, so a second server only adds hosting to manage.

### Free-tier traps to handle

- **Supabase pauses quiet projects.** Too little activity over 7 days [can pause a free project](https://supabase.com/docs/guides/platform/free-project-pausing), though a few database requests a day is typically enough. Add one daily Vercel cron job that makes 5 small database reads, and act on any warning email.
- **Vercel Hobby cron runs [once a day](https://vercel.com/docs/cron-jobs/usage-and-pricing), at any point in the hour.** Use it only for that daily read. Timed reminders run on Supabase Cron.
- **Supabase Free has no automatic backups.** Build encrypted export in Phase 3 and a monthly backup nudge in Phase 5.
- **iPhone push only works from the Home Screen.** It needs iOS 16.4 or later, a tap to allow notifications, and a visible notification every time.
- **Safari and the installed app keep separate storage.** Do login, vault setup and pairing inside the installed app. Use codes, not links.
- **Login emails are limited on free Supabase.** Use email and password with email confirmation off, create the two accounts, then turn sign-ups off.

## Profiles, sharing and privacy

She owns the data. Her logs are encrypted on her phone before upload, because whoever runs the Supabase project could otherwise open the database and read everything.

### Who can see what

She sets these switches while pairing and can change them at any time. Every switch starts off except the first two.

| Data | Her | Him | Default |
| --- | --- | --- | --- |
| Current phase and cycle day | Full | View if shared | On |
| Period dates and predictions | Full | View if shared | On |
| Fertile window and ovulation | Full | View if shared | Off |
| Mood and energy | Full | View if shared | Off |
| Symptoms | Full | View if shared | Off |
| “What I need today” card | Full | View if shared | Off |
| Pregnancy mode updates | Full | View if shared | Off |
| Sex, sex drive, tests, weight, medicines | Full | Never | No switch |
| Private notes and doctor’s report | Full | Never | No switch |
| Couple space notes and quizzes | Full | Full | Shared by both |

He can never edit her data. The app must not tell him when a switch is off or that something was hidden; the card just does not appear.

### How it works

1. On first login she creates a vault passphrase. The phone generates a random AES-256-GCM key and encrypts every log with it.
2. That key is locked with the passphrase (PBKDF2-SHA-256, 600,000 rounds, random salt) and with a one-time recovery code. Only the locked copies are uploaded.
3. Predictions, charts and reports are calculated on her phone from the unlocked data.
4. Her phone writes a small shared snapshot holding only the fields she switched on. His app reads that snapshot and nothing else.
5. “Stop sharing” deletes the snapshot, ends the link on the server and clears his cached copy the next time his app opens.

### Requirements

- Row Level Security on every table, with automated tests that try to read across accounts.
- She creates the passphrase and recovery code herself and keeps them private. If both are lost, her logs cannot be recovered; say so clearly on that screen.
- Optional PIN or Face ID app lock, plus an auto-lock timer.
- Discreet notification text by default, such as “You have a reminder”.
- Pairing codes have 8 characters, expire after 15 minutes, work once and allow 5 attempts.
- No analytics, ad trackers, third-party fonts or error-reporting services. Never log health data to the console or server.
- One-tap encrypted export, readable JSON export, and full account deletion.

Encryption stops casual viewing of the database. It cannot protect against someone who changes the app’s code, so she is still trusting the person who builds it.

## Screens and features

Her app has five tabs: Today, Calendar, Log (+), Insights and Us. His has four: Today, Calendar, Learn and Us. Profile and settings open from the avatar.

### Her onboarding

1. Name, birth year and time zone
2. Goal: track cycle, trying to conceive, pregnant, or perimenopause
3. First day of last period, usual cycle length and usual period length, each with “Not sure”
4. Birth control: none, condom, pill, patch, ring, hormonal IUD, copper IUD, implant, injection, other
5. Known conditions, optional
6. Vault passphrase and recovery code
7. App lock and notifications

### Her Today tab

- Week strip across the top; tap any day to view or edit it.
- Large cycle ring showing cycle day, phase and one main message, such as “Period likely in 5 days” or “Period day 2”.
- One big button: **Log period**, or **Period ended** while bleeding.
- Likely range for the next period, never just a single date.
- Pregnancy chance as low, medium or high, never “safe”.
- Symptoms she may feel today (Phase 6), daily cards (Phase 7) and energy score (Phase 8).

### Calendar tab

- Month and year views, with past months and 6 months of predictions.
- Logged period: solid. Predicted period: outlined. Fertile days: tinted. Ovulation: marked dot. Use shape as well as colour.
- **Edit period dates** mode: tap days on or off, then save.
- Tapping a day shows its log.

### Daily log

| Category | Options |
| --- | --- |
| Flow | Spotting, light, medium, heavy, very heavy |
| Bleeding details | Clots, colour, products used per day |
| Pain | Cramps, headache, migraine, backache, breast tenderness, ovulation pain, pelvic pain, joint or muscle pain, each rated 1 to 3 |
| Body | Bloating, acne, fatigue, dizziness, nausea, hot flushes, night sweats, chills, swelling, itching, dryness, burning |
| Digestion | Constipation, diarrhoea, gas, cravings, low appetite, high appetite |
| Mood | Calm, happy, energetic, playful, sad, anxious, irritable, mood swings, angry, low, foggy, overwhelmed, self-critical, sensitive |
| Energy and sleep | Energy 1 to 5, hours slept, sleep quality, insomnia |
| Discharge | None, sticky, creamy, watery, egg white, spotting, unusual |
| Sex | None, protected, unprotected, solo, sex drive low, normal or high |
| Tests | Ovulation (LH) and pregnancy tests: negative, positive, unclear |
| Measurements | Basal temperature, weight, water |
| Activity | Rest, walk, run, gym, yoga, cycling, swimming, dance, sport |
| Pill and medicines | Taken, late, missed; painkillers with name and time |
| Other | Travel, stress, illness, alcohol, private note, custom tags |

Show her most-used items first. Let her hide, reorder and search categories. Support °C/°F and kg/lb.

### Insights tab

- Average cycle and period length, shortest, longest and variation.
- Charts for cycle length, period length, temperature, weight, sleep and symptom frequency by phase.
- Cycle history bars, one row per cycle.
- Symptom patterns, doctor’s report, articles, assistant and checker.

### His app

- **Today:** shared phase in plain words, what it can feel like, one useful thing to do today, and her “What I need today” card.
- **Calendar:** view only, showing only what she shares.
- **Learn:** partner cards and articles on the cycle, PMS, period pain and how to help.
- **Alerts:** period expected soon, period started, PMS days, and her new requests. She chooses which are allowed.
- Wording must never blame her mood on her cycle, or suggest he use the app to win an argument. Prompt him to ask how she feels.

### Us tab, for both

- Private notes, quick reactions and support requests: “Call me”, “Need space”, “Snacks please”, “Heating pad”.
- Couples quizzes that show answers only after both reply. Any question can be skipped.
- Polls and date ideas. Support two time zones, showing both local times.

### Look and feel

- Warm, calm and original. Rounded cards, soft gradients, one accent colour per phase, light and dark themes.
- Do not use Flo’s colours, mascot or illustrations. Draw simple shapes in code.
- Text contrast meets WCAG AA, tap targets are at least 44 px, and screen readers can use every control.
- Every screen needs a loading, empty, offline and error state.

## Prediction engine and health rules

Predictions use her recent cycles and simple maths on her phone. Every prediction shows a range: a study of 612,613 cycles found an average of [29.3 days, with ovulation timing varying widely](https://pubmed.ncbi.nlm.nih.gov/31482137/).

### Calculation rules

1. A cycle runs from the first day of one period to the day before the next. Spotting alone does not start a period.
2. Use the last 6 completed cycles of 15 to 60 days. Outside that, ask whether a period was missed in the log, and leave it out of the average.
3. **Three or more cycles:** weighted average, oldest weight 1, next 2, and so on. Round half up.
4. **Fewer than three:** add the logged lengths, fill up to three with her onboarding length, and divide by 3. If she was not sure, use 28.
5. **Range:** fewer than three cycles, ±3 days. Otherwise ± the rounded sample standard deviation, minimum 1.
6. **Period length:** average of the last 6 periods; default 5.
7. **Ovulation:** next period start minus 14 days. Once 3 cycles have a positive LH test or temperature rise, use her own average, limited to 7 to 19 days.
8. **Fertile window:** 5 days before ovulation to 1 day after. Shade the range days on each side more lightly.
9. **Late period:** count from the predicted start and say “any day now”. Do not silently push the date forward.
10. **Hormonal birth control or pregnancy:** hide ovulation, fertile days and pregnancy chance.
11. Store dates as plain local dates, never timestamps, so travel does not shift a period by a day.

The 7 to 19 day limit and fertile days follow [womenshealth.gov](https://womenshealth.gov/menstrual-cycle/your-menstrual-cycle), which says sperm can live 3 to 5 days and an egg 12 to 24 hours.

### Automated test cases

| Input | Next period | Range | Ovulation | Fertile window |
| --- | --- | --- | --- | --- |
| Last start 1 Jan 2027; cycles, oldest first: 28, 30, 27, 29, 31, 29 | 30 Jan 2027 | 29 to 31 Jan | 16 Jan | 11 to 17 Jan |
| Last start 10 Feb 2027; no history; usual length 28 | 10 Mar 2027 | 7 to 13 Mar | 24 Feb | 19 to 25 Feb |
| One cycle of 32; usual length 28 | 29 days after last start | ±3 days | 14 days before | By rule 8 |
| Cycles 28, 61, 29; usual length 28 | 28 days after last start; 61 left out | ±3 days | 14 days before | By rule 8 |

### Symptom predictions

Start after 3 completed cycles. Show a symptom as likely when it appeared within one day of the same cycle point in at least half of the last 6 cycles, and at least twice. Count from period start in the first half of the cycle and back from the next period in the second half.

### When to suggest a doctor

Show a calm card, never an alarm or a diagnosis. Thresholds follow [womenshealth.gov](https://womenshealth.gov/menstrual-cycle/your-menstrual-cycle); “twice in 6 cycles” is this app’s rule, to avoid flagging one odd month.

| Trigger | Message |
| --- | --- |
| Cycle under 24 or over 38 days, twice in 6 cycles | Worth raising with a doctor |
| No period for 90 days, not pregnant or breastfeeding | See a doctor |
| Bleeding over 8 days, twice in 6 cycles | Worth raising with a doctor |
| Soaking a pad or tampon every 1 to 2 hours, or clots larger than a quarter | Contact a doctor soon |
| Pain that stops school or work | See a doctor |
| Sudden high fever, vomiting or rash while using a tampon or cup | Remove it and get emergency care now |

### Safety text

- Show in onboarding, Calendar and trying-to-conceive mode: “Predictions are estimates. Do not use this app as birth control.”
- Health content is written for this app from public sources and is not medically reviewed. Show the source link and that label on every article.

## Data model

Her health records live only in `vault_items`, as encrypted text. Everything he can read sits in separate tables.

| Table | Main fields | Who can read |
| --- | --- | --- |
| `profiles` | user\_id, role, display\_name, timezone | Self; linked partner sees the name and time zone |
| `vault_keys` | user\_id, salt, rounds, key locked by passphrase, key locked by recovery code | Her |
| `vault_items` | id, user\_id, ciphertext, iv, version, updated\_at, deleted\_at | Her |
| `couples` | id, tracker\_id, partner\_id, status, linked\_at, ended\_at | Both |
| `pair_codes` | code\_hash, tracker\_id, expires\_at, attempts, used\_at | Server function only |
| `share_settings` | couple\_id, one true/false per switch | Her |
| `shared_snapshots` | couple\_id, payload, generated\_at | Both, while linked |
| `couple_posts` | couple\_id, author\_id, type, body, created\_at | Both, while linked |
| `quiz_answers` | couple\_id, quiz\_id, question\_id, user\_id, answer | Own; partner’s after both answer |
| `reminders` | user\_id, label, next\_fire\_at, repeat\_rule, timezone, enabled | Self |
| `push_subscriptions` | user\_id, endpoint, keys, last\_success\_at | Self |
| `reminder_log` | reminder\_id, due\_at, sent\_at, result | Self |

### Rules

- Encrypted item types: period, daily log, settings, pregnancy, custom tag and saved result.
- Build each `vault_items` id from an HMAC of type and date, so the database does not reveal which dates have logs.
- `reminders.label`, reminder times and `couple_posts` are not encrypted. Say so beside custom reminder text.
- Offline edits queue on the phone. If two devices edit the same day, the newest edit wins per category, not per day.
- Unique key on `reminder_log (reminder_id, due_at)` so no reminder sends twice.
- Keep every schema change as a numbered SQL migration in the repo.
- Keep the Supabase service key and private VAPID key in server secrets only, never in the browser bundle.

## Build phases

There are 12 phases, 0 to 11. The app is usable for both of you after Phase 5; Phases 6 to 10 add Flo’s Premium features and life stages.

*Diagram: Real data waits for the Phase 4 privacy gate (build order · 12 phases, 1 privacy gate)*

+ Foundation
+ Core app
+ Premium
+ Life stages
+ Yours
+ 0 Setup (Foundation)
+ 1 Login, vault (Foundation)
+ 2 Periods (Core app)
+ 3 Daily log (Core app)
+ 4 His profile (highlighted) · privacy gate (Core app)
+ 5 Reminders (Core app)
+ 6 Insights, PDF (Premium)
+ 7 Content, Us tab (Premium)
+ 8 Assistant (Premium)
+ 9 Pregnancy (Life stages)
+ 10 Final polish (Life stages)
+ 11 Your ideas (Yours)
+ 0 Setup → 1 Login, vault
+ 1 Login, vault → 2 Periods
+ 2 Periods → 3 Daily log
+ 3 Daily log → 4 His profile
+ 4 His profile → 5 Reminders
+ 5 Reminders → 6 Insights, PDF
+ 6 Insights, PDF → 7 Content, Us tab
+ 7 Content, Us tab → 8 Assistant
+ 8 Assistant → 9 Pregnancy
+ 9 Pregnancy → 10 Final polish
+ 10 Final polish → 11 Your ideas

Every arrow is a stop: Claude reports, you test, and it continues only on your go signal.

### Phase 0: Setup and an installable shell

**Build:** GitHub repo, Next.js app, Supabase project, Vercel deployment, theme, tab navigation, app icon, service worker, install guide for iPhone and Android, and the test setup.

**You do first:** create free GitHub, Vercel and Supabase accounts. Check that one of your 2 free Supabase project slots is open.

| Test | Expected result |
| --- | --- |
| Open the link on both phones and add it to the Home Screen | It opens full screen with its own icon and no browser bar |
| Tap every tab | Each opens a labelled empty screen |
| Turn on airplane mode and reopen | The app still opens and shows an offline notice |
| Check billing in Vercel and Supabase | Both show free plans with no card needed |

**Go signal:** `GO PHASE 1`

### Phase 1: Accounts, onboarding and vault

**Build:** login, two roles, her onboarding, a short partner onboarding, encryption vault, recovery code, app lock, settings and account deletion.

| Test | Expected result |
| --- | --- |
| Create one demo account per role | Each sees its own onboarding and tabs |
| Skip every optional question | Onboarding still finishes |
| Open `vault_items` in Supabase | Only unreadable encrypted text appears |
| Log in on a second device with the wrong passphrase, then the right one | The wrong one fails with a clear message; the right one unlocks |
| Unlock with the recovery code | The vault opens and asks for a new passphrase |
| Delete a demo account | Login fails and its rows are gone |

**Go signal:** `GO PHASE 2`

### Phase 2: Period tracking, calendar and predictions

**Build:** log and edit periods, cycle ring, week strip, calendar, prediction engine, phases, late-period state and doctor cards.

| Test | Expected result |
| --- | --- |
| Load the first test case from the prediction section | Next period 30 Jan 2027, range 29 to 31 Jan |
| Add, extend, shorten and delete a period | Ring, calendar and predictions update at once |
| Load “late period” demo data | It shows days late and does not move the predicted date |
| Set birth control to the pill | Ovulation, fertile days and pregnancy chance disappear |
| Change the phone’s time zone | Logged dates stay the same |

**Go signal:** `GO PHASE 3`

### Phase 3: Full daily log, import and backup

**Build:** every log category, custom tags, search, units, offline sync, encrypted backup and restore, readable export, and Flo import.

Flo sends exports on request through Help, then Contact us; [ask for the JSON file](https://help.flo.health/hc/en-us/articles/360054973811-How-do-I-export-my-data). Delivery [can take up to a month](https://flo.health/your-data-and-privacy), so request it now. Its file layout is not confirmed here, so write the importer against a sample with the personal values changed, show a preview, and ask before saving.

| Test | Expected result |
| --- | --- |
| Log flow, two symptoms, mood and water | It takes under 20 seconds and appears on the calendar |
| Log offline, then reconnect | “Waiting to sync” becomes “Synced”, with no duplicate |
| Edit the same day on two devices | Different categories both survive |
| Export, delete the data, then restore | Everything returns exactly |
| Import a sample file twice | A preview appears and the second import adds nothing |

**Go signal:** `GO PHASE 4`

### Phase 4: Boyfriend profile and sharing

**Build:** pairing code, sharing switches, “Preview what he sees”, shared snapshot, his Today and Calendar tabs, “What I need today”, pause and stop sharing.

| Test | Expected result |
| --- | --- |
| Pair the two demo accounts | The link works once; reusing the code fails |
| Turn each switch on and off | His app matches her preview each time |
| Log sex, weight and a private note | None of them appear anywhere in his app or its network responses |
| Tap Stop sharing | His next refresh shows no cycle data, and old data is not cached |
| Run the automated privacy tests | His account is refused on every private table |

**This is the privacy gate.** Real data goes in only after all five pass. Delete all demo data first.

**Go signal:** `GO PHASE 5`

### Phase 5: Reminders and notifications

**Build:** push for both phones, sent within about 5 minutes of the set time.

- Hers: period soon, period late, fertile window, pill, patch, ring, injection, daily log, water, sleep, temperature, medicine, doctor visit and monthly backup.
- His: period soon, period started, PMS days and support requests, only if she allows them.
- Settings: quiet hours, discreet text, snooze, test button and time zones.

| Test | Expected result |
| --- | --- |
| Tap Send test on each phone | A notification arrives with the app closed |
| Set a pill reminder 10 minutes ahead | It arrives once, within about 5 minutes of the set time |
| Set quiet hours | Nothing arrives until they end |
| Turn off partner alerts on her phone | He stops receiving them |
| Read a default notification on the lock screen | It does not mention periods or health |

Push is not guaranteed delivery. Do not rely on it as the only pill reminder.

**Go signal:** `GO PHASE 6`

### Phase 6: Premium insights and doctor’s report

**Build:** averages, trend charts, cycle history, symptom patterns and predictions, cycle comparison, and a PDF report covering 3, 6 or 12 months.

| Test | Expected result |
| --- | --- |
| Load 8 demo cycles | Averages match the answer sheet Claude supplies |
| Load only 1 cycle | It says more data is needed, not a made-up pattern |
| Load repeated headaches 2 days before each period | Headache shows as likely on that day next cycle |
| Create the PDF | It opens, covers the chosen dates, and leaves out sex and notes unless ticked |

**Go signal:** `GO PHASE 7`

### Phase 7: Content, courses and couple space

**Build:** 56 daily cards for her and 56 for him (14 per phase each), 40 articles, 4 courses of 5 lessons, 10 couples quizzes, saved items, search, read aloud, notes, reactions, polls and support requests.

Write everything fresh in Markdown files using womenshealth.gov, MedlinePlus and NHS pages as sources. Copy no text from Flo.

| Test | Expected result |
| --- | --- |
| Move the demo date through all four phases | Cards change and match the phase |
| Open 5 random articles | Each has a working source link and a “not medically reviewed” label |
| Answer a quiz on one phone only | Answers stay hidden until both reply |
| Send “Heating pad” from her phone | He gets it and can reply |

**Go signal:** `GO PHASE 8`

### Phase 8: Assistant, checker and energy score

**Build:**

- **Assistant:** guided chat with at least 25 topics and tappable replies, using her own logs. No free-text AI.
- **Checker:** question sets for irregular cycles, heavy bleeding, period pain and severe PMS. Ends with what she reported, whether to see a doctor, and a line for the PDF. Never names a condition as hers.
- **Energy score, 0 to 100:** sleep 35%, mood and energy 25%, symptoms 25%, activity 15%. Needs sleep plus one other item; missing items are left out and the weights rescaled.

| Test | Expected result |
| --- | --- |
| Walk through 5 assistant topics | Every path ends in an answer or a next step |
| Enter very heavy bleeding in the checker | It advises contacting a doctor soon |
| Enter sudden fever and rash with a tampon | It shows emergency advice first |
| Log nothing today | No energy score, with a prompt to log |

**Go signal:** `GO PHASE 9`

### Phase 9: Trying to conceive and pregnancy modes

**Build:**

- **Trying to conceive:** daily chance, LH and temperature chart, sex timing and test reminders.
- **Pregnancy:** due date, week-by-week baby and body cards, appointments, kick counter, contraction timer, weight and symptoms. Default due date is last period start + 280 days, adjusted for cycle length; a doctor’s date always overrides it.
- **Ending pregnancy mode:** birth or loss, chosen quietly in settings. After a loss, immediately stop baby content and alerts, show no celebration or reminder, and let her decide whether he is told.

| Test | Expected result |
| --- | --- |
| Last period 1 Jan 2027, 28-day cycle | Due date 8 Oct 2027 |
| Enter a different doctor’s date | All weeks move to match |
| Switch into and out of each mode | Past cycles stay intact |
| End the mode as a loss | All baby content and queued alerts stop at once |

**Go signal:** `GO PHASE 10`

### Phase 10: Perimenopause, recap and final polish

**Build:** optional perimenopause mode with a symptom score, yearly recap, dark mode polish, accessibility, speed, a full security review and a short user guide.

| Test | Expected result |
| --- | --- |
| Use the app for 7 days on both phones | No lost logs, duplicate alerts or crashes |
| Use large text and a screen reader | Main actions still work |
| Restore the latest backup on a fresh login | All data returns |
| Read the security report | No open high-risk issue, and no secret key in the browser code |

**Go signal:** `GO PHASE 11`, after the feature list below is filled in.

### Phase 11: Your custom features

Turn each idea in the next section into a mini-spec: who it is for, what it does, who can see the data, how to test it. Build one idea at a time with the same report and go signal.

## Custom features to add later

Fill this in together before Phase 11. She has the final say on anything that uses her data.

| Idea | Who asked | What it should do | Shared with him? |
| --- | --- | --- | --- |
|  |  |  |  |
|  |  |  |  |
|  |  |  |  |

### Questions to ask her

- What annoys you about Flo, and what do you use every day?
- Which symptoms do you want one tap away?
- What should he know without you having to say it?
- What should he never see or get alerts about?
- What helps on your worst days: food, calls, space, a heating pad?
- What name, colours and style would you like?

### Needed before Phase 0

- [ ] She agrees to use the app and has read the sharing table
- [ ] Phone models and software versions checked; iPhones need iOS 16.4 or later
- [ ] Flo data export requested, if she uses Flo now
- [ ] Decided who owns the Supabase account; hers gives her the most control

## Sources

- Flo: [Premium comparison](https://flo.health/flo-premium), [App Store page](https://apps.apple.com/us/app/flo-period-pregnancy-tracker/id1038369065), [partner data](https://help.flo.health/hc/en-us/articles/19872048333972-What-data-will-be-shared-with-my-partner), [partner tour](https://flo.health/product-tour/flo-for-partners)
- Review: [Healthline on Flo](https://www.healthline.com/health/flo-period-tracker)
- Health: [womenshealth.gov menstrual cycle](https://womenshealth.gov/menstrual-cycle/your-menstrual-cycle), [study of 612,613 cycles](https://pubmed.ncbi.nlm.nih.gov/31482137/)
- Hosting: [Supabase pricing](https://supabase.com/pricing.md), [Supabase pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Vercel cron](https://vercel.com/docs/cron-jobs/usage-and-pricing)
- Push: [Apple web push](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers.md)
