# 🐾 PawCare – Pet Grooming Appointment Platform

A modern, responsive web app where pet owners can manage pet profiles, book
grooming / veterinary appointments, and keep track of vaccination reminders.

Built with **Next.js (App Router) + TypeScript + Tailwind CSS + Shadcn-style UI
components + MongoDB (Mongoose) + Better Auth + Resend + Zod + React Hook Form**.

---

## ✨ Features

| Module | What it does |
| --- | --- |
| **Landing page** (`/`) | Playful-editorial design — condensed display type, hand-drawn dog & cat illustrations, scalloped sky-blue waves, asymmetric services, about, team, pet profiles, appointment status legend, testimonials, burgundy footer. **Live and dynamic**: the hero stat strip (pet profiles, visits booked, vets, services) and the "Happening now" booking feed are read from MongoDB on every request and count up when they scroll into view |
| **Four-role login tabs** | The login and register pages have **Patient / Vet / Groomer / Admin** tabs that explain each portal before you sign in |
| **Light & dark mode** | One-click sun/moon toggle in the navbar and dashboard, remembered across reloads, no flash on load |
| **Authentication** | Email + password register/login, Google OAuth, email verification (Resend), forgot/reset password |
| **Dashboard overview** (`/dashboard`) | Welcome banner, stat cards: pets, upcoming & completed appointments, upcoming vaccinations |
| **My Pets** (`/dashboard/pets`) | Add, view, edit, delete pets + individual pet detail page |
| **Grooming Services** (`/dashboard/services`) | Basic / Premium / Complete packages + veterinary consultation |
| **Appointments** (`/dashboard/appointments`) | Book (pet, service, date, time slot, notes), view details, cancel. **Unconfirmed bookings whose slot has passed are cancelled automatically** and the owner sees “wasn't confirmed in time — please book again” |
| **Vaccination Reminders** (`/dashboard/reminders`) | Add / edit / delete records, overdue & due-soon badges |
| **Profile** (`/dashboard/profile`) | Update name & photo, view verified email |
| **Choose a vet + free slots** | Veterinary bookings let the owner pick one of the demo doctors and then choose one of that doctor's **free slots** — each slot is either a **video call** or an **in-clinic** visit |
| **Nearby doctors** | Owners set their city/state in Profile; vets set their clinic address, city and state. The booking page lists **“Nearby to you”** doctors first (same city, then same state) and all other doctors below |
| **Video consultations** | Video appointments get a **Join call** button and a consultation room page for both the owner and the doctor |
| **Payments** | Every grooming service and vet visit can be paid **online via Razorpay** (UPI / cards / netbanking) or **cash / pay at store (COD)** — with a demo mode when no keys are set |
| **Notifications** | Bell in the dashboard with unread count, polling every 30s — a welcome note, status changes (confirmed / completed / cancelled by admin or vet), payment receipts, and a **“Please give rating to Dr. X”** prompt that opens the review form |
| **Feedback** | After a completed visit, owners rate the visit and leave a message — also reachable straight from the rating notification |
| **Separate portals** | A vet or admin login lands straight in `/vet` or `/admin` and **never sees the pet-owner dashboard** — the owner portal is only for pet parents |
| **Admin portal** (`/admin`) | Overview stats, all registered users, every appointment with Confirm / Complete / Cancel, latest feedback |
| **Vet portal** (`/vet`) | Doctor overview, **confirm / complete / cancel their own appointments**, **free-slot management**, **certificate management** (add / edit / delete / view image) and received feedback |
| **Create a new vet** | A vet account with no profile can **create its own doctor profile**, then add free slots — no admin action needed |
| **Health records** (`/dashboard/pets/[id]`) | Per-pet tabbed profile — Overview, **Health records** (checkup / diagnosis / prescription / lab report / surgery / other, with file links), **Growth** (weight & height history + chart) and **Grooming** history |
| **Health reminders** (`/dashboard/reminders`) | Two tabs — **Vaccinations** (from the vaccination log) and **Health reminders** (deworming, medication, checkup…) with add / edit / delete / complete and overdue, upcoming & completed sections |
| **Growth tracker** | Log weight (kg) and height (cm) with a date; the pet page shows latest / height / change chips and a line chart of the history |
| **Grooming history & gallery** | Groomers record a session (service, date, before/after photos, notes); owners see a gallery and can leave a **5-star review** on a completed session |
| **Four role dashboards** | **Owner**, **Admin**, **Veterinarian** and **Groomer** (`/groomer`) — each portal only shows what that role is allowed to touch, enforced on the server |
| **Appointment workflow** | Pending → Confirmed → **In Progress** → Completed / Cancelled. Owners can **reschedule** (the old slot is released automatically) and cancel; vets confirm / start / complete / cancel; admins can also assign a groomer |
| **Double-booking guard** | The same pet cannot hold two open appointments on the same date & time, and a doctor's slot can only be booked once |
| **Admin analytics** (`/admin/analytics`) | Real DB numbers — users, pets, appointments by status, revenue, **monthly booking & revenue charts**, popular services, status donut |
| **Services & pricing** (`/admin/services`) | Admin can create / edit services, change price & duration, and show or hide a service in the booking page |
| **Groomer portal** (`/groomer`) | Profile, assigned appointments with confirm / start / complete / cancel, pet profiles seen through visits, and grooming records with before/after photos |
| **Pet nutrition guide** (`/dashboard/nutrition`) | Per-pet daily calories (RER formula), meals, portion and food tips — clearly labelled **general guidance, not a diagnosis** |
| **Lost & found pets** (`/lost-found`) | Report a missing or found pet with photo, location and contact; the public board shows unresolved posts and lets the owner mark one resolved |
| **Pet adoption** (`/adoption`) | Admin-managed listings with photo, age, breed and description; visitors send an inquiry and admins mark a pet adopted |
| **Online vet consultations** (`/dashboard/consultations`) | Request a video consultation with a chosen vet; the request becomes a trackable appointment the vet confirms in the vet portal (no fake video call — a preparation checklist instead) |
| **Pet deletion guard** | A pet with a pending or confirmed appointment cannot be deleted (the visit would be orphaned) — the UI explains why |
| **Allergies & medications at a glance** | The pet overview collects every health record of type *allergy*, *condition* or *medication* into one card, so the owner (and the vet) sees the pet's health summary without opening the full file |
| **Payment history** (`/dashboard/payments`) | Every appointment that involved money — paid total, amount still due, method, receipt id and status |
| **Email notifications** | Status changes (confirmed / in progress / completed / cancelled) and payment receipts are emailed through the same Resend setup used for verification mails; without `RESEND_API_KEY` they are logged to the server console instead. In-app + email are written together, so one event never produces two alerts |
| **Platform activity** | The admin overview shows the newest members, the latest appointments and the latest reviews, all read live from MongoDB |

All dashboard data is stored in **MongoDB** and every query is scoped to the
signed-in user, so users can only see and modify their own records.

---

## 🧱 Tech stack

- **Next.js 16** (App Router, Server Components + Server Actions)
- **TypeScript** (strict)
- **Tailwind CSS 3** + hand-written Shadcn-style UI components
  (`src/components/ui`)
- **MongoDB Atlas** via **Mongoose** (`src/models`)
- **Better Auth** – credentials + Google OAuth, sessions, email verification
  (`src/lib/auth.ts`, `src/app/api/auth/[...all]/route.ts`)
- **Resend** – transactional emails (`src/lib/emails.ts`)
- **Zod** – client + server validation (`src/lib/validations`)
- **React Hook Form** + `@hookform/resolvers`
- **Lucide React** icons, **Sonner** toasts, **date-fns** date helpers

---

## 🚀 Getting started

### 1. Install

```bash
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env.local` and fill in the values:

```bash
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster0.example.mongodb.net/pawcare
BETTER_AUTH_SECRET=<openssl rand -base64 32>
NEXT_PUBLIC_APP_URL=http://localhost:3000

GOOGLE_CLIENT_ID=          # Google Cloud → APIs & Services → Credentials → OAuth
GOOGLE_CLIENT_SECRET=      # Authorized redirect URI: ${NEXT_PUBLIC_APP_URL}/api/auth/callback/google

RESEND_API_KEY=            # resend.com → API Keys
EMAIL_FROM=PawCare <onboarding@yourdomain.com>

ADMIN_EMAIL=admin@pawcare.in   # this account gets access to /admin (leave empty to disable)

VET_EMAILS=dr.sharma@pawcare.in, dr.verma@pawcare.in, dr.singh@pawcare.in

GROOMER_EMAILS=groomer@pawcare.in   # accounts that can open /groomer

RAZORPAY_KEY_ID=rzp_test_1AbcDefGhiJklMn   # Razorpay TEST keys only
RAZORPAY_KEY_SECRET=your_test_key_secret   # test keys never charge real money
# Leave both empty to use the built-in demo payment flow.
```

### Roles

| Role | How you get it | Where it leads |
| --- | --- | --- |
| **Admin** | Register the email in `ADMIN_EMAIL` | `/admin` |
| **Veterinarian** | Register an email in `VET_EMAILS` (or one already linked to a doctor profile) | `/vet` |
| **Groomer** | Register an email in `GROOMER_EMAILS` (or one linked to a groomer profile) | `/groomer` |
| **Pet owner** | Any other account | `/dashboard` |

The login and register pages have a **Patient / Vet / Admin** tab switcher — pick a
role to see what that login is for, then sign in or create the account with the
matching email. The role itself is always decided on the server.

The three doctor profiles (**VET-101** Dr. Ananya Sharma, **VET-102** Dr. Rohan
Verma, **VET-103** Dr. Harpreet Singh) are created in MongoDB automatically the
first time they are needed — no setup required. Each one is linked to the
matching email, so registering that email gives you the vet portal for that
doctor.

> **No Resend key yet?** The app still runs — verification/reset emails are
> skipped and the links are printed to the server console instead.

> **Admin portal:** register the account whose email matches `ADMIN_EMAIL`.
> It then sees an **Admin Portal** link in the dashboard sidebar and can reach
> `/admin`. Everyone else is redirected straight back to `/dashboard`.

### 3. Run

```bash
npm run dev        # http://localhost:3000
```

Production:

```bash
npm run build
npm start
```

---

## 📁 Project structure

```
src/
├── app/
│   ├── (auth)/                 # login, register, forgot/reset password, verify-email
│   ├── dashboard/              # overview, pets (+detail tabs), services, appointments, reminders,
│   │                           # grooming history, consultations, nutrition, lost & found, profile
│   ├── admin/                  # admin portal (overview, analytics, users, appointments, services,
│   │                           # groomers, adoption, reviews)
│   ├── vet/                    # vet portal (overview, appointments, pet records, slots, certificates)
│   ├── groomer/                # groomer portal (overview, appointments, pets, grooming records)
│   ├── lost-found/             # public lost & found board
│   ├── adoption/               # public adoption listings
│   ├── consultation/[id]/      # video consultation room
│   ├── api/auth/[...all]/      # Better Auth handler
│   └── actions/                # pets, appointments, vaccinations, profile, auth, admin, vet, certificates, feedback, slots, doctors, payments
├── components/
│   ├── ui/                     # Shadcn-style primitives (button, card, dialog, select, ...)
│   ├── layout/                 # site navbar + footer
│   ├── theme/                  # light/dark mode toggle
│   ├── admin/                  # admin portal shell, services / groomers / reviews managers
│   ├── vet/                    # vet portal shell, certificate dialog, clinic location form
│   ├── groomer/                # groomer portal shell, appointment list, profile form
│   ├── community/              # lost & found + adoption clients
│   ├── notifications/           # dashboard notification bell
│   ├── dashboard/              # dashboard feature components (booking, appointments, health,
│   │                           # growth, grooming, pet detail tabs, feedback dialog)
│   ├── forms/                  # auth forms
│   └── shared/                 # logo, stat cards, badges, empty states, scroll reveals
├── lib/
│   ├── auth.ts                 # Better Auth instance (MongoDB adapter + Resend hooks)
│   ├── auth-client.ts          # browser-side auth client
│   ├── db.ts                   # cached Mongoose connection + native Db handle
│   ├── session.ts              # getSession() / requireUser() helpers
│   ├── roles.ts                # admin / vet / owner role checks (server-only)
│   ├── doctors.ts              # the 3 seeded vets + doctor stats helper
│   ├── slots.ts                # doctor free-slot helpers (seed / add / remove / book)
│   ├── location.ts             # nearby matching (same city / same state) + labels
│   ├── razorpay.ts             # Razorpay client (test-mode keys) + demo fallback
│   ├── notifications.ts        # create / map notifications
│   ├── expiry.ts               # auto-cancel pending bookings whose slot passed
│   ├── pricing.ts              # service price lookup (async, DB-backed)
│   ├── services.ts             # service collection seed / CRUD helpers
│   ├── analytics.ts            # admin analytics aggregations
│   ├── nutrition.ts            # RER-based nutrition guidance
│   ├── access.ts               # per-pet access helper (owner / vet / admin / groomer)
│   ├── validations/            # Zod schemas
│   ├── constants.ts            # packages, time slots, nav
│   ├── mappers.ts              # Mongoose doc → DTO
│   └── format.ts               # date helpers
├── models/                     # Pet, Appointment, Vaccination, HealthRecord, Reminder, Measurement,
│                               # GroomingRecord, LostFound, Adoption, Groomer, Service, Doctor,
│                               # Certificate, Feedback, Notification, UserProfile (Mongoose)
└── types/                      # shared TypeScript types
```

---

## 🔐 Security notes

- Passwords are hashed by Better Auth (never stored in plain text).
- Sessions are cookie-based (`httpOnly`) and validated on every request.
- Every dashboard page and server action requires a session.
- All pet / appointment / vaccination queries filter by `ownerId`, and
  update/delete operations verify ownership before writing.
- The profile update looks the user up by **email from the session** — client
  supplied user ids are never trusted.
- The admin and vet portals check `ADMIN_EMAIL` / `VET_EMAILS` **on the
  server**; roles are never stored in the browser or accepted from the client.
- Certificates can only be edited or deleted by the vet account that owns them
  (`ownerUserId` + `doctorId` are both checked).
- Feedback can only be left by the owner of a **completed** appointment, and
  only once per appointment.
- Secrets live only in `.env.local` (never committed).
- Health records, measurements, reminders, grooming records, lost & found
  posts, adoption listings and services are all scoped to their owner (or to
  the vet / admin role that is allowed to write them) — see `src/lib/access.ts`.
- Uploads are URL references validated with Zod (http/https only) — no
  arbitrary file writes.

---

## 🗄️ Database collections

| Collection | Model | Key fields |
| --- | --- | --- |
| `user`, `session`, `account`, `verification` | Better Auth (managed) | auth data |
| `pets` | `Pet` | ownerId, name, type, breed, age, gender, weight, image |
| `appointments` | `Appointment` | ownerId, petId, serviceName, appointmentType (grooming / veterinary / wellness / boarding), appointmentDate, timeSlot, doctorId, doctorName, groomerId, groomerName, mode, slotId, reason, amount, paymentMethod, paymentStatus, notes, status, rescheduledFrom |
| `vaccinations` | `Vaccination` | ownerId, petId, vaccineName, vaccinationDate, nextDueDate, notes, createdByUserId, createdByName |
| `healthrecords` | `HealthRecord` | ownerId, petId, type, title, notes, recordDate, attachmentUrl, createdByUserId, createdByName |
| `reminders` | `Reminder` | ownerId, petId, title, kind, dueDate, notes, completed, completedAt |
| `measurements` | `Measurement` | ownerId, petId, weightKg, heightCm, measuredAt |
| `groomingrecords` | `GroomingRecord` | ownerId, petId, groomerId, groomerName, serviceName, visitDate, notes, beforeImage, afterImage, rating, review |
| `lostfounds` | `LostFound` | ownerId, ownerName, ownerContact, petName, type, status (missing / found / resolved), description, location, image, resolvedAt |
| `adoptions` | `Adoption` | ownerId, ownerName, ownerContact, petName, type, breed, age, gender, description, image, status (available / adopted), inquiryCount |
| `groomers` | `Groomer` | userId, name, email, phone, city, specialties, experienceYears, bio, active |
| `services` | `Service` | slug, name, kind, price, duration, description, services[], image, popular, active, sortOrder |
| `doctors` | `Doctor` | doctorId (VET-101…), name, qualification, specialty, experienceYears, image, bio, **clinicAddress, state, city**, email, **slots** (date, time, mode, isBooked) |
| `certificates` | `Certificate` | doctorId, ownerUserId, title, issuingOrganization, year, image |
| `feedbacks` | `Feedback` | ownerId, appointmentId, doctorId, rating (1–5), message |
| `userprofiles` | `UserProfile` | userId, state, city (the owner's location for nearby matching) |
| `notifications` | `Notification` | userId, type (status / rating_request / payment / welcome), title, message, appointmentId, doctorName, isRead |

Dates are stored as `YYYY-MM-DD` strings to avoid timezone surprises.

---

## 🎓 Notes for students

- **Server Actions** (`src/app/actions/*.ts`) are the "backend" of this app —
  they validate with Zod, check the session, touch MongoDB, and
  `revalidatePath()` so the UI updates instantly.
- The **MongoDB adapter** for Better Auth uses the *same* Mongoose connection
  (`conn.connection.getClient().db()`), so there is only one database
  connection in the whole app.
- Time slots are intentionally simple predefined values — no real-time
  availability engine (as specified).
- **Doctors are seeded, not registered.** `ensureDoctorsSeeded()` upserts the
  three profiles on first use, so the booking page always has doctors to show.
  A vet account is matched to its profile by email — there is no separate
  "doctor registration" form to explain.
- **Certificates** are plain records (title, organisation, year, optional image
  URL); the image is shown by the browser, so no file upload is needed.
- **Unconfirmed appointments expire on their own** (`src/lib/expiry.ts`): a
  pending booking whose slot is more than 30 minutes in the past is marked
  `cancelled` with `autoCancelled: true`, an “Appointment expired” notification
  is pushed, and the owner sees an “Expired” badge plus a “please book again”
  note. The sweep runs lazily on the appointment pages (one indexed query).
- **Nearby matching is a simple two-step rule** (`src/lib/location.ts`): same city → score 2, same state → score 1, anything else → 0. There is no geocoding or distance API, which keeps it easy to explain; the demo doctors are spread across Phagwara / Jalandhar / Jaipur so both groups are visible.
- **Free slots live on the doctor document** as a sub-document array. A slot is
  `{ date, time, mode: "video" | "in_clinic", isBooked }`. The three demo
  doctors get a week of slots the first time they are loaded; a vet can add or
  remove their own from `/vet/slots`.
- **Video calls are a demo room.** `/consultation/[id]` shows the appointment
  and a placeholder video panel — hook up a WebRTC provider (or Razorpay + a
  video SDK) to go live. Both the owner and the doctor can open it.
- **Appointments are price-stamped at booking time.** The amount comes from the
  server-side price table (`src/lib/pricing.ts`), never from the client.
- **Design tokens live in one place** (`src/app/globals.css` + `tailwind.config.ts`):
  cream `#F7F3ED` background, burgundy `#4B1029` headings, sky `#A5CBE8`
  decorative waves, muted pink `#ECA4C5` buttons, charcoal body text.
  **Anton** (condensed) for display headings, **DM Sans** for body,
  `--radius: 0.375rem` (no pill-shaped containers), and flat surfaces that
  rely on thin borders instead of shadows. Primitives live in
  `src/components/ui/`.
- **Retro illustration assets** (`public/images/illust-*.jpg`) are original
  hand-drawn-style dog / cat / grooming / vet artwork used by the landing
  page hero and service rows. `src/components/shared/wave.tsx` draws the
  scalloped section separators; `doodles.tsx` adds paw / sparkle accents.
- **The landing page is dynamic** (`export const dynamic = "force-dynamic"`) so
  `getSiteStats()` (`src/lib/site-stats.ts`) can read real counts — pets,
  visits, vets, services, average rating — plus the four most recent bookings.
  The numbers are rendered by a small client `StatCounter` that counts up on
  first scroll into view, and the whole helper is wrapped in try/catch so the
  page still renders if the database is unreachable.
- **Speed choices**: the Better Auth instance and the Mongoose connection are
  singletons, `getSession()` is cached per request, doctor seeding runs at most
  once every 5 minutes, the booking page reads every doctor's free slots in a
  single query (`listFreeSlotsForDoctors`), and pet / vaccination deletes
  update the list immediately (rolling back if the server rejects).
- **One mailer** (`src/lib/mailer.ts`) is used by both Better Auth and the
  appointment/payment alerts, so the Resend client, the "skip and log when no
  API key" behaviour and the sender address live in exactly one place.
- **Indexes** are declared on the fields the app actually queries:
  appointments by owner / doctor / pet+date+time and status, vaccinations by
  pet+date, measurements by pet+date, reminders by owner+due date, grooming
  records by owner+pet and groomer, lost & found and adoption listings by
  status, notifications by user+read, and a **unique index on
  `feedbacks.appointmentId`** so the "one review per visit" rule holds in the
  database too — not just in the action.
- **Notifications are created server-side** when an appointment changes
  status (`src/app/actions/admin.ts`, `src/app/actions/vet.ts`), when a payment
  lands (`payments.ts`), and once for new accounts. The bell only ever reads
  the signed-in user's own notifications.
- **Razorpay**: use **test keys only** (`rzp_test_…`) — they cannot charge real
  money. With `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` set, a real
  order is created and the Razorpay checkout popup is shown. Without keys the
  app records a clearly-labelled **demo payment** so the whole flow is still
  testable. COD bookings stay `not_required` and show "Pay at store".
- **Payment window**: the **Pay** button only appears while an appointment is
  still `pending` or `confirmed` *and* money is still owed. As soon as a vet or
  admin cancels it, it auto-expires, or the vet marks it **completed**, the
  button disappears (the row reads "Payment not taken"). The server actions
  (`createRazorpayOrder`, `markAppointmentPaid`) reject the same cases, so the
  rule holds even if the UI is bypassed.
- **Pet deletion guard**: a pet with a `pending` or `confirmed` appointment
  cannot be deleted. The dialog explains that the appointment must be
  cancelled first (or completed) — the profile can then be removed normally.
- Emails are plain HTML template strings in `src/lib/emails.ts` — easy to
  customise for a project presentation.
- **Status flow**: an appointment moves `pending → confirmed → in_progress →
  completed` (or `cancelled`). The vet, groomer and admin portals each expose
  exactly the transitions that make sense for their role, and the server
  action re-checks ownership and status before writing.
- **Rescheduling** releases the old doctor slot before taking the new one, so
  no slot is double-booked by the same appointment. The previous date/time is
  kept in `rescheduledFrom` and shown in the appointment detail dialog.
- **Admin analytics** reads MongoDB directly (`src/lib/analytics.ts`): monthly
  booking counts, revenue by month, appointments by status and the most
  booked services — rendered with the small pure-SVG chart components in
  `src/components/shared/charts.tsx` (no chart library).
- **Nutrition guidance** (`src/lib/nutrition.ts`) uses the standard RER
  formula (`70 × weight_kg^0.75`) with life-stage factors and is labelled in
  the UI as *general guidance, not a diagnosis*.
- **Consultation requests** are stored as `video` appointments, so they reuse
  the existing status, notification and payment logic. The consultation page
  is a preparation checklist rather than a fake video call.
