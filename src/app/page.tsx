import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  HeartHandshake,
  PawPrint,
  Scissors,
  Sparkles,
  Star,
  Stethoscope,
  Syringe,
} from "lucide-react";
import { SiteNavbar } from "@/components/layout/site-navbar";
import { SiteFooter } from "@/components/layout/site-footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Reveal } from "@/components/shared/reveal";
import { Wave, Squiggle } from "@/components/shared/wave";
import { PawDoodle } from "@/components/shared/doodles";
import { AppointmentStatusBadge } from "@/components/shared/status-badge";
import { LiveDot, StatCounter } from "@/components/shared/stat-counter";
import { getSiteStats } from "@/lib/site-stats";

export const dynamic = "force-dynamic";

/* ------------------------------------------------------------------ */
/*  Content                                                            */
/* ------------------------------------------------------------------ */

const SERVICES = [
  {
    id: "vet",
    number: "01",
    icon: Stethoscope,
    title: "Veterinary Consultations",
    description:
      "Check-ups, vaccinations and straight answers from vets who actually listen — in the clinic, or from your sofa.",
    image: "/images/illust-vet.jpg",
    alt: "Hand-drawn illustration of a veterinarian examining a dog",
    points: ["Same-week slots", "Video or in-clinic", "Records you can read"],
  },
  {
    id: "grooming",
    number: "02",
    icon: Scissors,
    title: "Grooming & Styling",
    description:
      "Baths, breed-specific trims, nails and ears — finished with a calm spa session they'll nap right through.",
    image: "/images/illust-grooming.jpg",
    alt: "Hand-drawn illustration of a dog enjoying a bubble bath",
    points: ["Sensitive-skin products", "Breed-specific styling", "Nails, ears & teeth"],
  },
  {
    id: "boarding",
    number: "03",
    icon: HeartHandshake,
    title: "Pet Boarding",
    description:
      "A supervised home-away-from-home with walks, playtime and photo updates while you're away.",
    image: "/images/mascot.jpg",
    alt: "A happy guest at the PawCare boarding room",
    points: ["Daily walks & play", "Photo updates to your phone", "Medication, handled with care"],
  },
  {
    id: "wellness",
    number: "04",
    icon: Syringe,
    title: "Wellness & Prevention",
    description:
      "Vaccination reminders, feeding guidance and weight checks that catch small problems before they grow.",
    image: "/images/illustration-care.jpg",
    alt: "A dog and a cat relaxing after a wellness check",
    points: ["Automatic reminders", "Nutrition guidance", "Weight tracking"],
  },
];

const TEAM = [
  {
    name: "Dr. Ananya Sharma",
    role: "Surgery & Orthopaedics",
    years: "9 yrs experience",
    image: "/images/doctor-sharma.jpg",
  },
  {
    name: "Dr. Rohan Verma",
    role: "Skin & Coat",
    years: "7 yrs experience",
    image: "/images/doctor-verma.jpg",
  },
  {
    name: "Dr. Harpreet Singh",
    role: "Internal Medicine",
    years: "15 yrs experience",
    image: "/images/doctor-singh.jpg",
  },
];

const PETS = [
  { name: "Bruno", breed: "Golden Retriever", age: "3 yrs", lastVisit: "Vaccination · 12 Oct", tone: "bg-primary/40" },
  { name: "Miso", breed: "Persian Cat", age: "2 yrs", lastVisit: "Grooming · 28 Sep", tone: "bg-secondary/60" },
  { name: "Rocky", breed: "German Shepherd", age: "5 yrs", lastVisit: "Check-up · 02 Sep", tone: "bg-primary/40" },
];

const TESTIMONIALS = [
  {
    quote:
      "Rocky used to hide when the brush came out. Now he waits by the door on grooming day — that's how gentle they are.",
    name: "Priya Sharma",
    detail: "Golden Retriever · Rocky",
  },
  {
    quote:
      "No more phone calls and waiting rooms. I pick a slot, get a reminder, and we're home before lunch.",
    name: "Arjun Mehta",
    detail: "Beagle · Cookie",
  },
  {
    quote:
      "The premium package is worth every rupee — trim, nails, ears, and all of Miso's records in one place.",
    name: "Simran Kaur",
    detail: "Persian Cat · Miso",
  },
];

const STEPS = [
  {
    title: "Tell us about them",
    body: "Add your pet's breed, age and weight once — every booking and record hangs off that profile.",
  },
  {
    title: "Pick a service & a time",
    body: "Choose a groomer or a vet, then grab one of their live slots. No phone tag, no guesswork.",
  },
  {
    title: "Follow the visit",
    body: "You see the status move from pending to confirmed to completed, and we remind you before it starts.",
  },
  {
    title: "Keep the record",
    body: "Notes, prescriptions, before-and-after photos and weight history stay on your pet's timeline.",
  },
];

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default async function HomePage() {
  const stats = await getSiteStats();

  const heroStats = [
    { label: "Pet profiles", value: stats.pets },
    { label: "Visits booked", value: stats.appointments },
    { label: "Certified vets", value: stats.vets },
    { label: "Services live", value: stats.services },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteNavbar />

      <main className="flex-1">
        {/* ------------------------------------------------ Hero */}
        <section id="home" className="relative overflow-hidden border-b border-border">
          {/* faint grid of dots for texture, very subtle */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(hsl(336_40%_18%/0.06)_1px,transparent_1px)] [background-size:26px_26px]" />

          <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-14 sm:px-6 sm:pt-20">
            <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto_1fr]">
              {/* Dog */}
              <Reveal className="order-2 flex justify-center lg:order-1">
                <img
                  src="/images/illust-dog.jpg"
                  alt="Hand-drawn illustration of a happy sitting dog"
                  className="w-52 animate-float sm:w-64 lg:w-full lg:max-w-xs"
                />
              </Reveal>

              {/* Copy */}
              <div className="order-1 text-center lg:order-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-burgundy">
                  <LiveDot />
                  Grooming · Vets · Boarding · Wellness
                </span>
                <h1 className="mt-6 font-display text-[2.9rem] uppercase leading-[0.9] text-burgundy sm:text-6xl lg:text-[4.4rem]">
                  The easy way to keep them{" "}
                  <span className="text-burgundy">happy &amp; healthy</span>
                </h1>
                <Squiggle className="mx-auto mt-5 text-burgundy/60" />
                <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-foreground/70 sm:text-lg">
                  Book a groomer or a vet in a couple of taps, keep every record
                  in one place, and never miss a vaccination again.
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <Button asChild size="lg">
                    <Link href="#services">
                      See what we do
                      <ArrowRight />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link href="/dashboard/appointments/new">
                      <CalendarDays />
                      Book a visit
                    </Link>
                  </Button>
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold uppercase tracking-[0.12em] text-foreground/50">
                  <span className="flex items-center gap-1.5">
                    <BadgeCheck className="h-4 w-4 text-burgundy" /> Certified vets
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-burgundy" /> Verified groomers
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Star className="h-4 w-4 fill-primary text-burgundy" />
                    {stats.rating > 0 ? `${stats.rating.toFixed(1)} / 5` : "New"} ·{" "}
                    {stats.reviewCount} reviews
                  </span>
                </div>
              </div>

              {/* Cat */}
              <Reveal className="order-3 flex justify-center">
                <img
                  src="/images/illust-cat.jpg"
                  alt="Hand-drawn illustration of an elegant sitting cat"
                  className="w-52 animate-float-delayed sm:w-64 lg:w-full lg:max-w-xs"
                />
              </Reveal>
            </div>

            {/* Live numbers — read from MongoDB on every request */}
            <Reveal className="mt-12">
              <div className="grid grid-cols-2 gap-px border border-border bg-border lg:grid-cols-4">
                {heroStats.map((stat) => (
                  <div
                    key={stat.label}
                    className="group bg-card p-5 text-center transition-colors hover:bg-secondary/50"
                  >
                    <p className="font-display text-3xl text-burgundy sm:text-4xl">
                      <StatCounter value={stat.value} />
                    </p>
                    <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-3 flex items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground/40">
                <LiveDot />
                Live numbers, straight from PawCare
              </p>
            </Reveal>
          </div>

          {/* scalloped blue wave */}
          <Wave className="mt-4" pathClassName="fill-secondary" />
        </section>

        {/* ------------------------------------------------ Services */}
        <section id="services" className="scroll-mt-20 border-b border-border">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <Reveal>
              <div className="mb-14 max-w-2xl">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-burgundy/70">
                  What we do
                </p>
                <h2 className="font-display text-4xl uppercase leading-[0.92] text-burgundy sm:text-5xl">
                  Everything they need, in one place
                </h2>
                <Squiggle className="mt-4 text-burgundy" />
              </div>
            </Reveal>

            <div className="space-y-16">
              {SERVICES.map((service, index) => {
                const flip = index % 2 === 1;
                return (
                  <Reveal key={service.id}>
                    <article
                      className={`group grid items-center gap-8 lg:gap-14 ${
                        flip ? "lg:grid-cols-[1.15fr_0.85fr]" : "lg:grid-cols-[0.85fr_1.15fr]"
                      }`}
                    >
                      <div className={flip ? "lg:order-2" : ""}>
                        <div className="flex items-baseline gap-4">
                          <span className="font-display text-6xl leading-none text-burgundy/25 transition-colors duration-300 group-hover:text-burgundy sm:text-7xl">
                            {service.number}
                          </span>
                          <span className="h-px flex-1 bg-border" />
                        </div>
                        <h3 className="mt-4 font-display text-3xl uppercase leading-[0.95] text-burgundy sm:text-4xl">
                          {service.title}
                        </h3>
                        <p className="mt-4 max-w-lg leading-relaxed text-foreground/70">
                          {service.description}
                        </p>
                        <ul className="mt-5 space-y-2">
                          {service.points.map((point) => (
                            <li
                              key={point}
                              className="flex items-center gap-2.5 text-sm font-medium text-foreground"
                            >
                              <PawPrint className="h-3.5 w-3.5 shrink-0 text-burgundy/50" />
                              {point}
                            </li>
                          ))}
                        </ul>
                        <Button asChild variant="outline" size="sm" className="mt-6">
                          <Link href="/dashboard/services" className="gap-1.5">
                            See packages
                            <ArrowUpRight className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </Link>
                        </Button>
                      </div>

                      <div className={flip ? "lg:order-1" : ""}>
                        <div className="relative">
                          <div className="absolute -left-3 -top-3 h-full w-full border border-burgundy/20 transition-transform duration-500 group-hover:-translate-x-1 group-hover:-translate-y-1" />
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={service.image}
                            alt={service.alt}
                            className="relative h-64 w-full border border-border object-cover transition-transform duration-500 group-hover:scale-[1.02] sm:h-80"
                          />
                          <span className="absolute -bottom-3 right-4 flex h-12 w-12 items-center justify-center rounded-sm bg-burgundy text-burgundy-foreground transition-transform duration-300 group-hover:rotate-6">
                            <service.icon className="h-6 w-6" />
                          </span>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------ Live activity */}
        <section className="border-b border-border bg-muted/40">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <Reveal>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-burgundy/70">
                    <LiveDot />
                    Happening now
                  </p>
                  <h2 className="font-display text-3xl uppercase leading-[0.95] text-burgundy sm:text-4xl">
                    Fresh bookings, live statuses
                  </h2>
                </div>
                <Button asChild variant="outline" size="sm" className="shrink-0">
                  <Link href="/dashboard/appointments/new">
                    Book yours
                    <ArrowRight />
                  </Link>
                </Button>
              </div>
            </Reveal>

            <Reveal className="mt-8">
              {stats.recent.length === 0 ? (
                <p className="border border-dashed border-border bg-card px-6 py-8 text-center text-sm text-muted-foreground">
                  No bookings yet — yours could be the first.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {stats.recent.map((row) => (
                    <div
                      key={row.id}
                      className="group border border-border bg-card p-4 transition-all duration-300 hover:-translate-y-1 hover:border-burgundy/40 hover:shadow-soft"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-display text-lg uppercase leading-none text-burgundy">
                          {row.petName}
                        </p>
                        <AppointmentStatusBadge status={row.status} />
                      </div>
                      <p className="mt-2 truncate text-xs text-muted-foreground">
                        {row.serviceName}
                      </p>
                      <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-foreground/40">
                        {row.date}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------ About */}
        <section id="about" className="scroll-mt-20 border-b border-border">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2">
            <Reveal>
              <div className="relative">
                <div className="absolute -right-4 -top-4 h-full w-full bg-secondary/70" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/illust-dog.jpg"
                  alt="Hand-drawn illustration of a dog"
                  className="relative w-full border border-border object-cover"
                />
                <div className="absolute -bottom-5 left-5 border border-border bg-background px-4 py-3">
                  <p className="font-display text-2xl leading-none text-burgundy">
                    <StatCounter value={stats.pets} />
                  </p>
                  <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Pets on PawCare
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal>
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-burgundy/70">
                Why PawCare
              </p>
              <h2 className="font-display text-4xl uppercase leading-[0.92] text-burgundy sm:text-5xl">
                Care that feels like home
              </h2>
              <Squiggle className="mt-4 text-burgundy" />
              <p className="mt-6 leading-relaxed text-foreground/70">
                PawCare started with a simple idea: every pet deserves care that
                feels like home. From the first bath to every vaccination after,
                we keep things gentle, honest and transparent — no jargon, no
                rushed appointments.
              </p>
              <p className="mt-4 leading-relaxed text-foreground/70">
                Every groomer is trained and background-verified, every
                veterinarian is certified, and every product we use is chosen for
                sensitive skin and coats.
              </p>
              <div className="mt-8 grid gap-px border border-border bg-border sm:grid-cols-3">
                {[
                  { value: stats.pets, label: "Pets cared for" },
                  { value: stats.appointments, label: "Visits completed" },
                  { value: stats.groomers, label: "Groomers on the team" },
                ].map((stat) => (
                  <div key={stat.label} className="bg-background p-5">
                    <p className="font-display text-2xl text-burgundy">
                      <StatCounter value={stat.value} />
                    </p>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ------------------------------------------------ How it works */}
        <section className="border-b border-border bg-secondary/45">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <Reveal>
              <div className="mb-12 max-w-2xl">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-burgundy/70">
                  How it works
                </p>
                <h2 className="font-display text-4xl uppercase leading-[0.92] text-burgundy sm:text-5xl">
                  Four steps, zero phone calls
                </h2>
                <Squiggle className="mt-4 text-burgundy" />
              </div>
            </Reveal>

            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, i) => (
                <Reveal key={step.title}>
                  <div className="group relative h-full border border-border bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-burgundy/40">
                    <span className="font-display text-5xl leading-none text-burgundy/20 transition-colors duration-300 group-hover:text-burgundy">
                      {i + 1}
                    </span>
                    <h3 className="mt-4 font-display text-xl uppercase leading-tight text-burgundy">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-foreground/70">
                      {step.body}
                    </p>
                    {i < STEPS.length - 1 && (
                      <ArrowRight className="absolute -right-4 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-burgundy/30 lg:block" />
                    )}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------ Team */}
        <section id="team" className="scroll-mt-20 border-b border-border">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <Reveal>
              <div className="mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-burgundy/70">
                    Our team
                  </p>
                  <h2 className="font-display text-4xl uppercase leading-[0.92] text-burgundy sm:text-5xl">
                    The humans behind the head scratches
                  </h2>
                </div>
                <Button asChild variant="outline" className="shrink-0">
                  <Link href="/dashboard/appointments/new">
                    Choose a vet
                    <ArrowRight />
                  </Link>
                </Button>
              </div>
            </Reveal>

            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {TEAM.map((member) => (
                <Reveal key={member.name}>
                  <article className="group">
                    <div className="relative overflow-hidden border border-border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={member.image}
                        alt={member.name}
                        className="h-72 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-1 bg-primary opacity-0 transition-opacity group-hover:opacity-100" />
                    </div>
                    <div className="mt-4 flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-2xl uppercase leading-none text-burgundy">
                          {member.name}
                        </h3>
                        <p className="mt-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                          {member.role}
                        </p>
                      </div>
                      <Badge className="shrink-0">{member.years}</Badge>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------ Pet profiles + appointments (sky band) */}
        <section className="border-b border-border bg-secondary/45">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="grid gap-14 lg:grid-cols-[1fr_1fr]">
              {/* Pet profiles */}
              <Reveal>
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-burgundy/70">
                  Pet profiles
                </p>
                <h2 className="font-display text-4xl uppercase leading-[0.92] text-burgundy">
                  Their whole story, in one place
                </h2>
                <p className="mt-4 max-w-md leading-relaxed text-foreground/70">
                  Breed, age, weight, vaccinations and every visit — stored
                  against each pet, so you never repeat yourself at the clinic.
                </p>

                <div className="mt-8 space-y-3">
                  {PETS.map((pet) => (
                    <div
                      key={pet.name}
                      className="group flex items-center gap-4 border border-border bg-background p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-burgundy/50"
                    >
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-sm ${pet.tone} transition-transform duration-300 group-hover:-rotate-6`}
                      >
                        <PawPrint className="h-5 w-5 text-burgundy" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-lg uppercase leading-none text-burgundy">
                          {pet.name}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {pet.breed} · {pet.age}
                        </p>
                      </div>
                      <span className="text-right text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                        {pet.lastVisit}
                      </span>
                    </div>
                  ))}
                </div>

                <Button asChild variant="outline" className="mt-7">
                  <Link href="/dashboard/pets">
                    Add your pet
                    <ArrowRight />
                  </Link>
                </Button>
              </Reveal>

              {/* Appointments */}
              <Reveal>
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-burgundy/70">
                  Appointments
                </p>
                <h2 className="font-display text-4xl uppercase leading-[0.92] text-burgundy">
                  Booked in a couple of taps
                </h2>
                <p className="mt-4 max-w-md leading-relaxed text-foreground/70">
                  Pick a service, grab a slot that suits you, and follow the
                  status as your vet confirms and completes the visit.
                </p>

                <div className="mt-8 space-y-3 border border-border bg-background p-5">
                  {[
                    ["Choose your pet", "Bruno"],
                    ["Pick a service", "Veterinary Consultation"],
                    ["Select a slot", "Tue, 9:00 AM"],
                    ["Add notes", "Optional"],
                  ].map(([label, value], i) => (
                    <div key={label} className="flex items-center gap-4">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-secondary/70 font-display text-sm text-burgundy">
                        {i + 1}
                      </span>
                      <span className="w-32 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                        {label}
                      </span>
                      <span className="text-sm font-medium text-foreground">{value}</span>
                    </div>
                  ))}
                  <Button asChild className="mt-3 w-full">
                    <Link href="/dashboard/appointments/new">
                      Start booking
                      <ArrowRight />
                    </Link>
                  </Button>
                </div>

                <div className="mt-6">
                  <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Status indicators
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <AppointmentStatusBadge status="pending" />
                    <AppointmentStatusBadge status="confirmed" />
                    <AppointmentStatusBadge status="in_progress" />
                    <AppointmentStatusBadge status="completed" />
                    <AppointmentStatusBadge status="cancelled" autoCancelled />
                    <AppointmentStatusBadge status="cancelled" />
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------ Testimonials */}
        <section className="border-b border-border">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <Reveal>
              <div className="mb-12 text-center">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-burgundy/70">
                  Kind words
                </p>
                <h2 className="font-display text-4xl uppercase leading-[0.92] text-burgundy sm:text-5xl">
                  Loved by pets &amp; their humans
                </h2>
              </div>
            </Reveal>

            <div className="grid gap-10 md:grid-cols-3">
              {TESTIMONIALS.map((t, i) => (
                <Reveal key={t.name}>
                  <figure
                    className={`group relative border border-border bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-burgundy/40 ${
                      i === 1 ? "md:mt-8" : ""
                    }`}
                  >
                    <span className="font-display text-6xl leading-none text-burgundy/30 transition-colors duration-300 group-hover:text-burgundy">
                      &ldquo;
                    </span>
                    <blockquote className="mt-2 leading-relaxed text-foreground/80">
                      {t.quote}
                    </blockquote>
                    <figcaption className="mt-5 flex items-center gap-3 border-t border-border pt-4">
                      <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-burgundy font-display text-sm text-burgundy-foreground">
                        {t.name.charAt(0)}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-burgundy">{t.name}</p>
                        <p className="text-xs text-muted-foreground">{t.detail}</p>
                      </div>
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------ CTA */}
        <section className="bg-burgundy text-burgundy-foreground">
          <Wave pathClassName="fill-burgundy" className="bg-background" />
          <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-20">
            <Reveal>
              <PawDoodle className="mb-5 justify-center" count={2} />
              <h2 className="font-display text-4xl uppercase leading-[0.92] sm:text-5xl">
                Give them the good stuff
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-burgundy-foreground/75">
                Create a free account and book your first grooming session or vet
                visit in minutes — your pet's whole record comes with you.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button asChild size="lg">
                  <Link href="/register">
                    Get started free
                    <ArrowRight />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-burgundy-foreground/40 text-burgundy-foreground hover:border-primary hover:bg-primary/20 hover:text-burgundy-foreground"
                >
                  <Link href="/login">Sign in</Link>
                </Button>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
