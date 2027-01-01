import { Heart } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { bootstrap } from "@/lib/bootstrap";
import { DEFAULT_TIMEZONE, isValidTimeZone, toDayKey } from "@/lib/dates";
import { ensureProfile } from "@/services/profiles.service";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Set up your space" };
export const dynamic = "force-dynamic";

function dateInput(value?: Date | null): string {
  return value ? toDayKey(new Date(value), "UTC") : "";
}

export default async function OnboardingPage() {
  await bootstrap();
  const user = await requireUser();
  const profile = await ensureProfile(user);
  if (profile.onboardingComplete) redirect("/dashboard");

  const headerList = await headers();
  const detectedHeader = headerList.get("x-timezone");
  const timezone = profile.timezone || (detectedHeader && isValidTimeZone(detectedHeader) ? detectedHeader : DEFAULT_TIMEZONE);

  return (
    <div className="min-h-dvh bg-[var(--canvas)]">
      <div className="hero-glow">
        <header className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <ThemeToggle />
        </header>
        <div className="mx-auto max-w-3xl px-4 pb-8 text-center sm:px-6">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/70 bg-white/70 px-3 py-1 text-[11px] font-medium text-deeprose dark:border-rose-300/20 dark:bg-white/5 dark:text-rose-200">
            <Heart className="size-3" /> Two hearts. One story.
          </p>
          <h1 className="display mt-3 text-3xl font-semibold text-ink sm:text-4xl">Let&apos;s set up your room</h1>
          <p className="mt-2 text-sm text-muted">
            A few gentle details now, so the app feels like yours from the very first page.
          </p>
        </div>
      </div>
      <div className="mx-auto w-full max-w-3xl px-4 pb-16 sm:px-6">
        <OnboardingWizard
          detectedTimezone={timezone}
          initial={{
            fullName: profile.fullName || user.name || "",
            nickname: profile.nickname ?? "",
            dateOfBirth: dateInput(profile.dateOfBirth),
            timezone,
            bio: profile.bio ?? "",
            partnerFullName: profile.partnerFullName ?? "",
            partnerEmail: profile.partnerEmail ?? "",
            partnerDateOfBirth: dateInput(profile.partnerDateOfBirth),
            relationshipStartDate: dateInput(profile.relationshipStartDate),
            anniversaryDate: dateInput(profile.anniversaryDate),
            relationshipNickname: profile.relationshipNickname ?? "",
          }}
        />
      </div>
    </div>
  );
}
