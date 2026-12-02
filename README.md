# 🐾 PawCare – Pet Grooming Appointment Platform

A modern, responsive web app where pet owners can manage pet profiles, book
grooming / veterinary appointments, and keep track of vaccination reminders.

Built with **Next.js (App Router) + TypeScript + Tailwind CSS + Shadcn-style UI
components + MongoDB (Mongoose) + Better Auth + Resend + Zod + React Hook Form**.

---

## ✨ Features

| Module | What it does |
| --- | --- |
| **Landing page** (`/`) | Hero with mascot art, animated stat counters, popular services, how it works, why PawCare, testimonials, CTA, footer |
| **Light & dark mode** | One-click sun/moon toggle in the navbar and dashboard, remembered across reloads, no flash on load |
| **Authentication** | Email + password register/login, Google OAuth, email verification (Resend), forgot/reset password |
| **Dashboard overview** (`/dashboard`) | Welcome banner, stat cards: pets, upcoming & completed appointments, upcoming vaccinations |
| **My Pets** (`/dashboard/pets`) | Add, view, edit, delete pets + individual pet detail page |
| **Grooming Services** (`/dashboard/services`) | Basic / Premium / Complete packages + veterinary consultation |
| **Appointments** (`/dashboard/appointments`) | Book (pet, service, date, time slot, notes), view details, cancel |
| **Vaccination Reminders** (`/dashboard/reminders`) | Add / edit / delete records, overdue & due-soon badges |
| **Profile** (`/dashboard/profile`) | Update name & photo, view verified email |
| **Choose a vet + free slots** | Veterinary bookings let the owner pick one of the demo doctors and then choose one of that doctor's **free slots** — each slot is either a **video call** or an **in-clinic** visit |
| **Nearby doctors** | Owners set their city/state in Profile; vets set their clinic address, city and state. The booking page lists **“Nearby to you”** doctors first (same city, then same state) and all other doctors below |
| **Video consultations** | Video appointments get a **Join call** button and a consultation room page for both the owner and the doctor |
| **Payments** | Every grooming service and vet visit can be paid **online via Razorpay** (UPI / cards / netbanking) or **cash / pay at store (COD)** — with a demo mode when no keys are set |
| **Notifications** | Bell in the dashboard with unread count, polling every 15s — a welcome note, status changes (confirmed / completed / cancelled by admin or vet), payment receipts, and a **“Please give rating to Dr. X”** prompt that opens the review form |
| **Feedback** | After a completed visit, owners rate the visit and leave a message — also reachable straight from the rating notification |
| **Admin portal** (`/admin`) | Overview stats, all registered users, every appointment with Confirm / Complete / Cancel, latest feedback |
| **Vet portal** (`/vet`) | Doctor overview, **confirm / complete / cancel their own appointments**, **free-slot management**, **certificate management** (add / edit / delete / view image) and received feedback |
| **Create a new vet** | A vet account with no profile can **create its own doctor profile**, then add free slots — no admin action needed |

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

RAZORPAY_KEY_ID=rzp_test_1AbcDefGhiJklMn   # Razorpay TEST keys only
RAZORPAY_KEY_SECRET=your_test_key_secret   # test keys never charge real money
# Leave both empty to use the built-in demo payment flow.
```

### Roles

| Role | How you get it | Where it leads |
| --- | --- | --- |
| **Admin** | Register the email in `ADMIN_EMAIL` | `/admin` |
| **Veterinarian** | Register an email in `VET_EMAILS` (or one already linked to a doctor profile) | `/vet` |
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
│   ├── dashboard/              # overview, pets, services, appointments, reminders, profile
│   ├── admin/                  # admin portal (overview, users, appointments)
│   ├── vet/                    # vet portal (overview, appointments, slots, certificates)
│   ├── consultation/[id]/      # video consultation room
│   ├── api/auth/[...all]/      # Better Auth handler
│   └── actions/                # pets, appointments, vaccinations, profile, auth, admin, vet, certificates, feedback, slots, doctors, payments
├── components/
│   ├── ui/                     # Shadcn-style primitives (button, card, dialog, select, ...)
│   ├── layout/                 # site navbar + footer
│   ├── theme/                  # light/dark mode toggle
│   ├── admin/                  # admin portal shell + appointment manager
│   ├── vet/                    # vet portal shell, certificate dialog
│   ├── notifications/           # dashboard notification bell
│   ├── dashboard/              # dashboard feature components, feedback dialog
│   ├── forms/                  # auth forms
│   └── shared/                 # logo, stat cards, badges, empty states, scroll reveals, counters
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
│   ├── pricing.ts              # service price lookup
│   ├── validations/            # Zod schemas
│   ├── constants.ts            # packages, time slots, nav
│   ├── mappers.ts              # Mongoose doc → DTO
│   └── format.ts               # date helpers
├── models/                     # Pet, Appointment, Vaccination, Doctor, Certificate, Feedback, Notification (Mongoose)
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

---

## 🗄️ Database collections

| Collection | Model | Key fields |
| --- | --- | --- |
| `user`, `session`, `account`, `verification` | Better Auth (managed) | auth data |
| `pets` | `Pet` | ownerId, name, type, breed, age, gender, weight, image |
| `appointments` | `Appointment` | ownerId, petId, serviceName, appointmentType, appointmentDate, timeSlot, doctorId, doctorName, notes, status |
| `vaccinations` | `Vaccination` | ownerId, petId, vaccineName, vaccinationDate, nextDueDate, notes |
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
- **Notifications are created server-side** when an appointment changes
  status (`src/app/actions/admin.ts`, `src/app/actions/vet.ts`), when a payment
  lands (`payments.ts`), and once for new accounts. The bell only ever reads
  the signed-in user's own notifications.
- **Razorpay**: use **test keys only** (`rzp_test_…`) — they cannot charge real
  money. With `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` set, a real
  order is created and the Razorpay checkout popup is shown. Without keys the
  app records a clearly-labelled **demo payment** so the whole flow is still
  testable. COD bookings stay `not_required` and show "Pay at store".
- Emails are plain HTML template strings in `src/lib/emails.ts` — easy to
  customise for a project presentation.
