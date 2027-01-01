"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, CalendarHeart, Check, Heart, Loader2, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { finishOnboarding, saveOnboardingPersonal, saveOnboardingRelationship } from "@/app/actions/profile";
import { FormError } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const FALLBACK_ZONES = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Madrid",
  "Europe/Moscow",
  "Africa/Cairo",
  "Africa/Lagos",
  "Africa/Johannesburg",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "America/Mexico_City",
  "America/Toronto",
  "Australia/Sydney",
  "Australia/Perth",
  "Pacific/Auckland",
  "UTC",
];

export function OnboardingWizard({
  initial,
  detectedTimezone,
}: {
  initial: {
    fullName: string;
    nickname: string;
    dateOfBirth: string;
    timezone: string;
    bio: string;
    partnerFullName: string;
    partnerEmail: string;
    partnerDateOfBirth: string;
    relationshipStartDate: string;
    anniversaryDate: string;
    relationshipNickname: string;
  };
  detectedTimezone: string;
}) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState(initial);

  const zones = useMemo(() => {
    try {
      const supported = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf;
      const list = supported ? supported("timeZone") : [];
      return list.length > 40 ? list : FALLBACK_ZONES;
    } catch {
      return FALLBACK_ZONES;
    }
  }, []);

  const update = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const steps = [
    { title: "About you", description: "The name your partner actually uses." },
    { title: "About us", description: "Skip anything you are not sure about — you can add it later." },
    { title: "Ready", description: "One last breath before the first page." },
  ];

  const savePersonal = () => {
    setError(null);
    startTransition(async () => {
      const result = await saveOnboardingPersonal({
        fullName: form.fullName,
        nickname: form.nickname || null,
        dateOfBirth: form.dateOfBirth || null,
        timezone: form.timezone || detectedTimezone,
        avatarUrl: null,
        bio: form.bio || null,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setStep(1);
    });
  };

  const saveRelationship = (skip: boolean) => {
    setError(null);
    startTransition(async () => {
      const result = await saveOnboardingRelationship({
        partnerFullName: skip ? null : form.partnerFullName || null,
        partnerEmail: skip ? null : form.partnerEmail || null,
        partnerDateOfBirth: skip ? null : form.partnerDateOfBirth || null,
        relationshipStartDate: skip ? null : form.relationshipStartDate || null,
        anniversaryDate: skip ? null : form.anniversaryDate || null,
        relationshipNickname: skip ? null : form.relationshipNickname || null,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setStep(2);
    });
  };

  const finish = (connectNow: boolean) => {
    startTransition(async () => {
      const result = await finishOnboarding();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success("Your room is ready");
      router.push(connectNow ? "/connect-partner" : "/dashboard");
      router.refresh();
    });
  };

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-7 flex items-center gap-3">
        {steps.map((item, index) => (
          <div key={item.title} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full text-[11px] font-semibold transition-colors",
                index < step
                  ? "bg-emerald-500 text-white"
                  : index === step
                    ? "bg-deeprose text-white"
                    : "bg-[var(--line)] text-muted",
              )}
            >
              {index < step ? <Check className="size-3.5" /> : index + 1}
            </span>
            <span
              className={cn(
                "hidden text-[11.5px] font-medium sm:block",
                index === step ? "text-ink" : "text-muted",
              )}
            >
              {item.title}
            </span>
            {index < steps.length - 1 && <span className="h-px flex-1 bg-[var(--line)]" />}
          </div>
        ))}
      </div>

      <div className="surface-card overflow-hidden">
        <div className="border-b border-[var(--line)] bg-gradient-to-r from-rose-50/80 to-lavender-50/60 px-6 py-5 dark:from-rose-300/5 dark:to-lavender-300/5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-500">
            Step {step + 1} of {steps.length}
          </p>
          <h1 className="display mt-1 text-2xl font-semibold text-ink">{steps[step].title}</h1>
          <p className="mt-1 text-[13px] text-muted">{steps[step].description}</p>
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={reduce ? undefined : { opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? undefined : { opacity: 0, x: -24 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4"
            >
              {step === 0 && (
                <>
                  <FormError message={error} />
                  <div className="space-y-1.5">
                    <Label htmlFor="fullName">Full name</Label>
                    <Input id="fullName" value={form.fullName} onChange={update("fullName")} placeholder="Aarav Mehta" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="nickname">Preferred nickname</Label>
                      <Input id="nickname" value={form.nickname} onChange={update("nickname")} placeholder="Aaru" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="dob">Date of birth</Label>
                      <Input id="dob" type="date" value={form.dateOfBirth} onChange={update("dateOfBirth")} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="timezone">Timezone</Label>
                    <select
                      id="timezone"
                      value={form.timezone || detectedTimezone}
                      onChange={update("timezone")}
                      className="flex h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-sm text-ink focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-200 dark:focus:ring-rose-300/25"
                    >
                      {zones.map((zone) => (
                        <option key={zone} value={zone}>
                          {zone}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11.5px] text-muted">
                      Streaks and calendar days are calculated in your couple timezone, from trusted server timestamps.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="bio">A line about you (optional)</Label>
                    <Textarea
                      id="bio"
                      value={form.bio}
                      onChange={update("bio")}
                      rows={3}
                      maxLength={280}
                      placeholder="Overthinks playlists, makes excellent chai."
                    />
                  </div>
                  <Button className="w-full" onClick={savePersonal} disabled={pending || form.fullName.trim().length < 2}>
                    {pending && <Loader2 className="size-4 animate-spin" />}
                    Continue <ArrowRight className="size-4" />
                  </Button>
                </>
              )}

              {step === 1 && (
                <>
                  <FormError message={error} />
                  <div className="flex items-center gap-2 rounded-2xl bg-rose-50/70 px-3.5 py-2.5 text-[12.5px] text-rose-800 dark:bg-rose-300/5 dark:text-rose-200">
                    <Heart className="size-4 shrink-0" />
                    These details are optional. Your partner can confirm or correct their own name, birthday and email later.
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="partnerName">Partner&apos;s full name</Label>
                      <Input
                        id="partnerName"
                        value={form.partnerFullName}
                        onChange={update("partnerFullName")}
                        placeholder="Riya Sharma"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="partnerEmail">Partner&apos;s email</Label>
                      <Input
                        id="partnerEmail"
                        type="email"
                        value={form.partnerEmail}
                        onChange={update("partnerEmail")}
                        placeholder="riya@example.com"
                      />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="partnerDob">Partner&apos;s birthday</Label>
                      <Input
                        id="partnerDob"
                        type="date"
                        value={form.partnerDateOfBirth}
                        onChange={update("partnerDateOfBirth")}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="relationshipNickname">Our nickname</Label>
                      <Input
                        id="relationshipNickname"
                        value={form.relationshipNickname}
                        onChange={update("relationshipNickname")}
                        placeholder="Team Us"
                      />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="start">Together since</Label>
                      <Input
                        id="start"
                        type="date"
                        value={form.relationshipStartDate}
                        onChange={update("relationshipStartDate")}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="anniversary">Anniversary</Label>
                      <Input
                        id="anniversary"
                        type="date"
                        value={form.anniversaryDate}
                        onChange={update("anniversaryDate")}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button variant="ghost" onClick={() => setStep(0)} disabled={pending}>
                      <ArrowLeft className="size-4" /> Back
                    </Button>
                    <Button variant="secondary" className="flex-1" onClick={() => saveRelationship(true)} disabled={pending}>
                      Skip for now
                    </Button>
                    <Button className="flex-1" onClick={() => saveRelationship(false)} disabled={pending}>
                      {pending && <Loader2 className="size-4 animate-spin" />}
                      Save and continue
                    </Button>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <FormError message={error} />
                  <div className="rounded-3xl romantic-gradient p-6 text-center">
                    <Sparkles className="mx-auto size-8 text-deeprose dark:text-rose-200" />
                    <p className="hand mt-3 text-lg leading-snug text-ink">
                      Every great story starts with one honest page.
                    </p>
                    <p className="mt-2 text-[12.5px] text-muted">
                      Next: invite your partner. Nothing is shared until you both agree.
                    </p>
                  </div>
                  <ul className="space-y-2 text-[13px] text-muted">
                    <li className="flex items-center gap-2">
                      <CalendarHeart className="size-4 text-rose-400" /> Countdowns for birthdays and anniversaries
                    </li>
                    <li className="flex items-center gap-2">
                      <Heart className="size-4 text-rose-400" /> Private or shared diary pages, your choice each time
                    </li>
                    <li className="flex items-center gap-2">
                      <Sparkles className="size-4 text-rose-400" /> 30-day celebrations with confetti and badges
                    </li>
                  </ul>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button variant="secondary" className="flex-1" onClick={() => finish(false)} disabled={pending}>
                      Go to my dashboard
                    </Button>
                    <Button className="flex-1" onClick={() => finish(true)} disabled={pending}>
                      {pending && <Loader2 className="size-4 animate-spin" />}
                      Invite my partner
                    </Button>
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
