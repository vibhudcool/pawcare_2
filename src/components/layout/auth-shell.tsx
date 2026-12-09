import Link from "next/link";
import { BadgeCheck, CalendarCheck2, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Squiggle } from "@/components/shared/wave";

const points = [
  { icon: CalendarCheck2, text: "Book grooming and vet visits in a couple of taps" },
  { icon: ShieldCheck, text: "Certified, background-verified groomers and vets" },
  { icon: Sparkles, text: "Vaccination reminders so you never miss a date" },
];

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1fr_1fr]">
      {/* Editorial panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-burgundy p-10 text-burgundy-foreground lg:flex">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-primary/20" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-72 w-72 rounded-full bg-secondary/20" />

        <div className="relative">
          <Link href="/" aria-label="PawCare home">
            <Logo />
          </Link>
        </div>

        <div className="relative">
          <h1 className="font-display text-5xl uppercase leading-[0.92]">
            Because your pets deserve the{" "}
            <span className="text-burgundy">best care</span>.
          </h1>
          <Squiggle className="mt-5 text-burgundy" />
          <p className="mt-5 max-w-md leading-relaxed text-burgundy-foreground/75">
            One friendly place for grooming, vet consultations, video visits and
            vaccination reminders.
          </p>

          <ul className="mt-8 space-y-3">
            {points.map((point) => (
              <li
                key={point.text}
                className="flex items-center gap-3 border border-burgundy-foreground/20 bg-burgundy-foreground/5 px-4 py-3 text-sm"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-primary text-burgundy">
                  <point.icon className="h-4 w-4" />
                </span>
                {point.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-end justify-between gap-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/illust-cat.jpg"
            alt=""
            className="h-44 w-auto animate-float-soft"
          />
          <div className="border border-burgundy-foreground/20 px-4 py-3 text-right">
            <p className="flex items-center justify-end gap-1.5 font-display text-2xl leading-none">
              <BadgeCheck className="h-5 w-5 text-burgundy" /> 4.9/5
            </p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-burgundy-foreground/60">
              800+ reviews
            </p>
          </div>
        </div>
      </aside>

      {/* Form */}
      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link href="/" aria-label="PawCare home">
              <Logo size="lg" />
            </Link>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
