# Between Us

**Two hearts. One story. Endless memories.**

A private digital world for couples: a shared diary, memory scrapbook, future love letters, streaks, achievements, moods and rituals — built so that only the two people in a room can read what lives inside it.

Next.js 16 (App Router) · TypeScript (strict) · Tailwind CSS · shadcn-style UI + Radix · Framer Motion · Lucide · Server Actions & Route Handlers · MongoDB Atlas + Mongoose · Better Auth · Zod · React Hook Form · Cloudinary · Resend · Recharts · PWA · Vercel.

---

## Contents

1. [What is implemented](#what-is-implemented)
2. [Architecture](#architecture)
3. [Database model](#database-model)
4. [Folder structure](#folder-structure)
5. [Local development](#local-development)
6. [MongoDB Atlas setup](#mongodb-atlas-setup)
7. [Seeding and admin provisioning](#seeding-and-admin-provisioning)
8. [Deploying to Vercel](#deploying-to-vercel)
9. [Security and privacy model](#security-and-privacy-model)
10. [Honest limitations](#honest-limitations)
11. [Testing](#testing)
12. [Scripts](#scripts)

---

## What is implemented

Every feature below is wired to the real backend: server actions / route handlers, Zod validation, a persistence layer, and server-side authorization. There are no mock APIs, no hardcoded statistics and no dead buttons.

| Area | Detail |
| --- | --- |
| **Auth** | Email + password, email verification, password reset, Google OAuth (when configured), TOTP two-factor for admins and members, suspended-account screen, secure HttpOnly cookies, rate limiting |
| **Onboarding** | Animated multi-step wizard: personal details, relationship details, optional partner details; partner can later correct their own data |
| **Partner matching** | Invitations by verified email only, accept / reject / cancel, exactly two members per room, one active room per person, self-pairing and duplicate-pair protection, concurrency-safe accept, secure disconnect with immediate access revocation and data export |
| **Dashboard** | Days together, days-to-anniversary countdowns, your streak and theirs, couple streak, current mood of both, daily question, quick actions, recent pages, recent memories |
| **Diary** | Rich-text editor (server-sanitised HTML), autosaving drafts, moods, tags, photos/videos/voice notes, private vs shared visibility, favourites, search + mood filter, month calendar, pagination, partner reactions and comments, sections My diary / Partner's / Shared / Favourites / Drafts |
| **Streaks** | Server-trusted day keys in the couple timezone, drafts excluded, one day counted once, idempotent writes, backdate-proof (timestamp comes from the server), longest-streak history, 30/60/90 …365-day milestone celebrations persisted so a refresh never re-triggers them |
| **Heatmap** | GitHub-style 371-day contribution map, per-member and per-room activity series |
| **Achievements** | 27 seeded achievements across Common / Rare / Epic / Legendary with condition-driven evaluation, progress %, gallery, featured profile badge |
| **Memories** | Timeline gallery with Polaroid styling, categories, favourites, albums, full-screen viewer, authenticated media delivery |
| **Letters** | Future letters sealed by the server clock (content is never serialised while locked) and Open When letters filed by feeling, with templates |
| **Mood** | Daily check-in, private or shared, 30-day trend, distribution charts, partner's latest shared mood; explicitly not a medical tool |
| **Daily question** | Curated library, both answers revealed only after both submit, full history |
| **Bucket list** | Categories, priorities, target dates, completion tracking and progress |
| **Calendar** | Month grid, special dates with yearly recurrence, automatic birthday/anniversary countdowns, relationship milestones |
| **Affection** | Virtual hugs/kisses/notes with unseen indicators |
| **Voice memories** | In-browser recording or upload, private per-room delivery, duration tracking |
| **On this day** | Entries and photos from the same calendar day in previous years |
| **Yearly rewind** | Slides, stats, favourite memories, most-written pages — built only from content the viewer may already read |
| **Notifications** | In-app feed, email (Resend), web push with VAPID, per-type preferences, scheduled jobs for reminders and letter unlocks, previews that never contain private content |
| **Profile & settings** | Editable profile and avatar, field-level privacy toggles, notification preferences, couple timezone and dates, data export, deletion request, partner disconnect, 2FA |
| **Admin portal** (`/admin`) | Aggregate stats, member list and detail (metadata + counts only), couples, achievement catalogue, question library, announcements, support queue, analytics, append-only audit log, platform settings, maintenance mode |
| **PWA** | Manifest, maskable icons, service worker with an offline page; private routes are never cached |

---

## Architecture

```
Browser ──▶ proxy.ts (edge, cookie presence only)
        ──▶ Server Component / Server Action / Route Handler
                 │  1. requireUser / requireCouple / requireAdmin  ← session + role
                 │  2. Zod validation of every payload            ← validations/*
                 │  3. service call                               ← services/*
                 │  4. membership + visibility filters           ← room isolation
                 ▼
        Data layer (lib/db): Mongoose + MongoDB Atlas  ·or·  persistent local store
```

* **Server Components by default.** Client components are limited to interactive leaves (editors, pickers, dialogs, charts).
* **One authorization path.** Pages call `requireCouple()`, actions call `requireCouple()`/`requireAdmin()`, API routes call `apiUser()` + `getActiveRoom()`. Services never trust a client-supplied `userId`, `role` or `roomId`.
* **`proxy.ts` is a pre-check.** It only inspects whether a session cookie exists so anonymous visitors are bounced before React boots. It is not the security boundary; see [Security](#security-and-privacy-model).
* **Dual data backend.** With `MONGODB_URI` set, Mongoose models (`models/index.ts`) talk to Atlas. Without it — local dev, previews, tests — the same query API runs against an atomic JSON store (`.data/between-us.json`). Both expose identical `repo()` semantics and the same unique indexes.

---

## Database model

36 collections. Bold = tenant (couple-room) scoped.

| Collection | Purpose / key relations |
| --- | --- |
| `user`, `session`, `account`, `verification`, `twoFactor` | Better Auth. `role` (`user`/`admin`), `suspended`, `twoFactorEnabled` |
| `userProfile` | 1:1 with user. Names, birthday, timezone, bio, avatar, partner hints, relationship dates, `privacy`, `featuredAchievement` |
| `coupleRoom` | **Tenant root.** `members[2]`, `status`, `timezone`, `pairKey` (unique), relationship dates |
| `partnerInvitation` | Email-addressed invite, status lifecycle, single-use token |
| `**diaryEntry`** | Author, title, sanitised HTML + plain text, mood, tags, visibility, status, `dayKey`, attachments, word count |
| `**diaryReaction`**, `**diaryComment`** | One reaction per member per entry; comments authored by members |
| `**memory`**, `**album**` | Timeline entries and collections |
| `**loveLetter**` | `future` (sealed, `unlockAt`) or `open-when` (category), sender/recipient, attachments |
| `**moodEntry`** | One per member per day, visibility-scoped |
| `dailyQuestion` (global) | Admin-managed library |
| `**questionAnswer`** | One per member per question per day; reveal gated on both |
| `**bucketListItem`**, `**specialEvent`**, `**affectionEvent`**, `**voiceMemory`** | Shared rituals |
| `streak`, `**coupleStreak**`, `**dailyActivity`** | Streak state; daily activity is the unique (user, dayKey) ledger used by heatmaps |
| `achievement` (global), `**userAchievement`** | Catalogue + per-member unlocks (unique userId+code) |
| `**celebrationEvent`** | Persisted milestone celebrations (unique userId+key) |
| `notification`, `notificationPreference`, `pushSubscription` | Delivery channels |
| `**supportTicket`**, `announcement`, `adminAuditLog`, `appSettings`, `accountDeletionRequest` | Support, comms, audit, platform switches |
| `**mediaAsset`** | Uploaded files with room ownership so delivery can be authorised |

Full schemas: `src/models/index.ts` (Mongoose) and `src/types/index.ts` (domain types). Unique indexes are declared once in `src/lib/db/collections.ts` and applied to both backends.

---

## Folder structure

```
src/
  app/
    (marketing)/           landing, about, privacy, terms
    (auth)/                login, register, forgot/reset password, verify email, suspended
    (app)/                 authenticated shell
      dashboard/ diary/ partner-diary/ memories/ albums/ letters/ open-when/
      mood/ daily-question/ bucket-list/ calendar/ voice-memories/
      on-this-day/ rewind/ streaks/ achievements/ notifications/
      profile/ settings/ support/ connect-partner/
    onboarding/            animated wizard (own layout)
    admin/                 layout + overview, users, couples, achievements,
                           questions, announcements, support, analytics,
                           audit-logs, settings
    api/
      auth/[...all]/       Better Auth handler
      media/upload/        authenticated upload (fallback when Cloudinary is off)
      media/[id]/          membership-checked delivery
      account/export/      personal data export
    actions/               server actions: profile, couple, diary, memories,
                           letters, engagement, notifications, celebrations,
                           media, voice, admin, account
    layout.tsx globals.css offline/
  components/              ui primitives, shell, theme, shared, and per-feature dirs
  hooks/                   small client hooks
  lib/                     auth, db, session, actions, mail, push, dates, streak,
                           sanitize, proxy-rules, constants, utils
  models/                  Mongoose schemas + index declarations
  services/                business logic (one module per domain)
  tests/                   vitest unit + integration specs
  types/                   domain types, ActionResult
  validations/             Zod schemas shared by UI and server
public/                    manifest, service worker, icons
scripts/                   seed.ts, provision-admin.ts
```

---

## Local development

```bash
git clone <your-repo> between-us
cd between-us
npm install
cp .env.example .env.local          # fill BETTER_AUTH_SECRET at minimum
npm run dev                         # http://localhost:3000
```

Useful extras:

```bash
npm run typecheck                   # tsc --noEmit (strict)
npm run test                        # vitest unit + integration
npm run db:seed                     # demo couples, diaries, letters, memories
npm run admin:provision             # create the first administrator
npm run build                       # production build
```

Notes for local runs:

* **No MongoDB?** Everything still works. The data layer persists to `.data/between-us.json` and media to `.data/uploads/`. Both are gitignored.
* **No Resend key?** Emails (verification, invitation, unlock) are appended to `.data/outbox.jsonl` — open that file to grab a verification link.
* **No Cloudinary keys?** Uploads go to `/api/media/upload` and are served through `/api/media/[id]` after a room-membership check.
* **Stop the dev server before running `db:seed` / `admin:provision`.** They write to the same local store, and the running server holds an in-memory snapshot.

Seeded accounts (password `Heartbeat123`, or `SEED_PASSWORD`):

| Email | State |
| --- | --- |
| `aarav@example.com` | Coupled with Meera, ~47-day streak |
| `meera@example.com` | Coupled with Aarav, ~33-day streak |
| `rohan@example.com` | Coupled with Sana |
| `sana@example.com` | Coupled with Rohan |
| `kabir@example.com` | Solo, one pending invitation to send |

---

## MongoDB Atlas setup

1. Create a free **M0** cluster at <https://cloud.mongodb.com>.
2. **Database Access → Add New Database User** — username/password, role `readWrite` on the app database only.
3. **Network Access → Add IP Address** — for Vercel, `0.0.0.0/0` (or your egress ranges); for local dev, your IP.
4. **Connect → Drivers** and copy the `mongodb+srv://…` string into `MONGODB_URI`, adding a database name: `…/between-us?retryWrites=true&w=majority`.
5. Restart the app. `ensureDatabaseIndexes()` runs on first connection and creates the 36 collections plus every unique/secondary index (`src/lib/db/collections.ts`).
6. Seed or provision:
   ```bash
   MONGODB_URI="mongodb+srv://…" npm run db:seed
   ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="a-long-passphrase" npm run admin:provision
   ```

The app never creates the first admin through the UI. Public registration always creates a `role: "user"` account.

---

## Deploying to Vercel

1. Push the repository to GitHub and **Import Project** in Vercel. Framework preset: Next.js. No build overrides needed.
2. Add environment variables (Project → Settings → Environment Variables) for **Production** and **Preview**:

   | Key | Required | Notes |
   | --- | --- | --- |
   | `BETTER_AUTH_SECRET` | ✅ | `openssl rand -base64 32` |
   | `NEXT_PUBLIC_APP_URL` | ✅ | `https://your-domain.com` |
   | `BETTER_AUTH_URL` | ✅ | same as above |
   | `MONGODB_URI` | ✅ (prod) | Atlas SRV string |
   | `RESEND_API_KEY`, `EMAIL_FROM` | recommended | verification, invitations, unlocks |
   | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | optional | add `https://your-domain.com/api/auth/callback/google` as an authorised redirect URI |
   | `CLOUDINARY_*` | optional | enables signed direct uploads |
   | `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | optional | web push |
   | `CRON_SECRET` | recommended | protects `/api/cron/jobs` |
   | `DEFAULT_TIMEZONE` | optional | fallback before a couple chooses |

3. Deploy, then provision the first administrator against production:
   ```bash
   MONGODB_URI="mongodb+srv://…" \
   ADMIN_EMAIL="you@example.com" \
   ADMIN_PASSWORD="a-long-passphrase" \
   npm run admin:provision
   ```
4. **Storage caveat.** Vercel's filesystem is ephemeral. Configure Cloudinary (`CLOUDINARY_*`) for production media; the local upload fallback is intended for development only.
5. **Scheduled jobs.** Reminders and letter unlocks are exposed as idempotent service functions (`runScheduledJobs` in `services/notifications.service.ts` / `processLetterUnlocks` in `services/letters.service.ts`). With Vercel Cron, add:
   ```json
   { "crons": [{ "path": "/api/cron/jobs", "schedule": "0 * * * *" }] }
   ```
   The route requires `Authorization: Bearer $CRON_SECRET` (or `?secret=…`) in production and runs
   `runScheduledJobs()`: unlock notifications, one daily streak reminder per member after 19:00 local
   (never more than once a day), and cleanup of stale celebrations. Every job is idempotent.
6. Verify the deployment: `https://your-domain.com/api/health` reports backend, mail and media mode without exposing secrets.

---

## Security and privacy model

**Identity & sessions**
* Better Auth with the MongoDB adapter (memory adapter locally), 30-day rotating sessions, `HttpOnly` + `SameSite=Lax` cookies, `Secure` automatically on HTTPS, cookie cache capped at 5 minutes.
* Email verification is required before accepting a partner invitation.
* TOTP two-factor via Better Auth's reviewed implementation; admins are expected to enable it.
* Rate limits on auth endpoints (Better Auth) plus per-action throttles (invitations, upload intents).

**Authorization**
* Every page resolves the session on the server: `requireUser`, `requireCouple`, `requireAdmin`. Unauthorized users are redirected, never shown a half-rendered page.
* Every server action re-parses its input with the same Zod schema the form uses, then re-checks the actor's room membership.
* Every route handler re-authenticates (`apiUser()`), then authorises against a room fetched from the database — never from the query string or body.
* Room isolation: reads go through `getActiveRoom(userId)` / `requireCouple()`, which require `status === "active"` **and** `members.includes(userId)`. `getEntryForViewer` additionally re-checks both on every call, so a stale room object cannot leak content.
* IDOR: object ids are resolved *inside* the room context, so a valid id from another room returns `null`/404 (covered by tests).
* Disconnect sets the room to `disconnected` and revokes both members immediately; historic rows are never transferred to the other person.

**Content safety**
* Rich-text HTML is sanitised server-side (`lib/sanitize.ts`) with an allow-list of tags/attributes; links must be `http(s)`. The editor pastes as plain text.
* Attachments are private by default: Cloudinary assets are recorded with their room, and local files are only streamed through `/api/media/[id]` after a membership check. No public URLs are generated.
* Email and push payloads contain neutral subjects ("something new in your diary") — never entry text, letter content or moods.
* Admin surfaces expose counts, statuses and timestamps. There is no code path that loads diary entries, letters, moods or media for an admin.

**Data protection**
* Input validation with Zod everywhere; MongoDB/Mongoose parameterised queries (no string-concatenated queries).
* Security headers (`X-Frame-Options: DENY`, `nosniff`, referrer policy, permissions policy) and `Cache-Control: no-store` on API routes.
* Logs are redacted: services never log entry bodies, letter content or tokens. Audit logs record admin actions with target ids only.
* Self-service export (`/api/account/export`) and a documented account-deletion request flow.
* `proxy.ts` provides a preliminary edge check only. It cannot read the database, so it never makes authorization decisions.

---

## Honest limitations

* **No end-to-end encryption.** Content is encrypted in transit (TLS) and at rest by the database provider, but the application can read it while serving it. That means **a server operator with database and application access could technically read your diary, letters and memories.** If you need true E2EE, do not store plaintext on the server — that is a different architecture (client-held keys) and is not what this build implements. Anyone claiming "only the couple can decrypt" for this codebase would be wrong.
* **Password hashing** is delegated to Better Auth's built-in scrypt/Argon support; no custom cryptography is implemented anywhere.
* **Sealed letters** are enforced by withholding content from the response, not by encrypting with a time-locked key. Someone with direct database access can read a sealed letter early.
* **Media without Cloudinary** lands on the local filesystem, which is ephemeral on Vercel. Production should configure Cloudinary.
* **Scheduled notifications** need an external scheduler (Vercel Cron or similar); nothing runs them automatically in a single-instance dev server.
* **Screenshot/exfil by a partner** is out of scope: once a letter is open, its recipient can copy it.
* The local JSON data backend exists so the project runs without Atlas. It is a development convenience, not a production database.

---

## Testing

```bash
npm run test
```

Vitest, node environment, each spec in its own throwaway data directory (35 tests across 5 files).

| Spec | Covers |
| --- | --- |
| `src/tests/streak.test.ts` | Streak state machine: first day, same-day idempotency, gaps, milestones, historical recomputation order-independence, timezone-correct day keys |
| `src/tests/privacy.test.ts` | Partner cannot read private entries; shared entries visible; cross-room IDOR blocked; media delivery requires membership; single active room per pair; double-accept rejected; self-pairing rejected; disconnect revokes access without transferring content; sealed letters withhold content until the server clock passes; daily answers reveal only after both submit; achievements are idempotent; day keys come from trusted timestamps |
| `src/tests/diary-flow.test.ts` | Draft autosave never touches streaks; publishing from draft counts the day once; published pages are not overwritten by autosave; non-owners cannot edit; favourites filter and delete; bucket completion, one-mood-per-day, room-scoped memories |
| `src/tests/sanitize.test.ts` | XSS stripping (script tags, event handlers, `javascript:` URLs), allow-listed formatting, plain-text extraction |
| `src/tests/proxy-rules.test.ts` | Anonymous redirects, signed-in `/login` bounce, public paths untouched, cookie detection |

Browser-driven end-to-end tests are not included; the critical security paths above are covered at the service/authorization boundary, which is where they are actually enforced.

---

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Next dev server on `0.0.0.0:3000` |
| `npm run build` / `npm start` | Production build / serve |
| `npm run typecheck` | TypeScript strict check |
| `npm run test` / `test:watch` | Vitest |
| `npm run db:seed` | Two connected couples, one solo member, diaries, memories, letters, moods, questions, bucket list, calendar dates, achievements |
| `npm run admin:provision` | Create or promote the first admin (never via the UI) |

---

Built with care for the two of you. 💞
