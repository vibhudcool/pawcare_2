import Link from "next/link";
import { CalendarCheck2, PawPrint, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/shared/logo";

const points = [
  { icon: CalendarCheck2, text: "Book grooming & vet visits in a couple of taps" },
  { icon: ShieldCheck, text: "Certified, background-verified groomers and vets" },
  { icon: Sparkles, text: "Vaccination reminders so you never miss a date" },
];

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-background">
      {/* Decorative panel */}
      <aside className="relative hidden w-[46%] overflow-hidden border-r border-border bg-secondary/50 lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-accent/15 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-dots opacity-50" />

        <div className="relative px-10 pt-10">
          <Link href="/" aria-label="PawCare home">
            <Logo />
          </Link>
        </div>

        <div className="relative flex flex-1 flex-col justify-center px-10 pb-10">
          <h1 className="max-w-md font-display text-4xl font-extrabold leading-tight text-foreground">
            Because your pets deserve the{" "}
            <span className="text-primary">best care</span>.
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
            One friendly place for grooming, vet consultations, video visits and
            vaccination reminders.
          </p>

          <ul className="mt-8 space-y-3">
            {points.map((point) => (
              <li
                key={point.text}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card/80 px-4 py-3 text-sm font-semibold text-foreground shadow-soft backdrop-blur"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <point.icon className="h-4.5 w-4.5" />
                </span>
                {point.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative px-10 pb-10">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-lift">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/mascot.jpg"
              alt="The PawCare mascot"
              className="h-56 w-full object-cover"
            />
            <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-card/90 px-3 py-1.5 text-xs font-bold text-foreground shadow-soft backdrop-blur">
              <PawPrint className="h-3.5 w-3.5 text-primary" />
              2,000+ happy pets
            </div>
          </div>
        </div>
      </aside>

      {/* Form side */}
      <div className="relative flex flex-1 flex-col overflow-hidden">
        <div className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-primary/10 blur-3xl lg:hidden" />
        <header className="flex items-center justify-between px-6 py-6 sm:px-10">
          <Link href="/" aria-label="PawCare home">
            <Logo />
          </Link>
          <span className="hidden items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold text-muted-foreground sm:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            Secure sign in
          </span>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 pb-16 sm:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
