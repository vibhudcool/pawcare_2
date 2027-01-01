"use client";

import { CheckCircle2, Loader2, MailWarning } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { FormError } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

type State = "idle" | "verifying" | "verified" | "failed";

export function VerifyEmailClient() {
  const params = useSearchParams();
  const token = params.get("token");
  const [state, setState] = useState<State>(token ? "verifying" : "idle");
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    (async () => {
      const response = await fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`, {
        headers: { accept: "application/json" },
      });
      if (!active) return;
      if (response.ok) {
        setState("verified");
      } else {
        const payload = await response.json().catch(() => ({}));
        setState("failed");
        setError(payload?.message ?? "This verification link is invalid or has expired.");
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  if (state === "verifying") {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <Loader2 className="size-7 animate-spin text-deeprose" />
        <p className="text-sm text-muted">Verifying your email…</p>
      </div>
    );
  }

  if (state === "verified") {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
          <CheckCircle2 className="size-7" />
        </span>
        <p className="text-sm leading-relaxed text-muted">
          Your email is verified. Your partner can now safely find you, and connection requests will reach you.
        </p>
        <Button asChild className="mt-2">
          <Link href="/dashboard">Go to my room</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {state === "failed" && <FormError message={error} />}
      <div className="flex items-start gap-3 rounded-2xl border border-[var(--line)] bg-[var(--elevated)] p-4">
        <MailWarning className="mt-0.5 size-5 shrink-0 text-rose-500" />
        <p className="text-[13px] leading-relaxed text-muted">
          Enter your email address and we&apos;ll send a fresh verification link. Until you verify, your partner cannot
          match with you by email.
        </p>
      </div>
      {sent ? (
        <p className="rounded-2xl bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-800 dark:bg-rose-300/5 dark:text-rose-200">
          If that address belongs to an account, a new link is on its way.
        </p>
      ) : (
        <form
          className="space-y-3"
          onSubmit={async (event) => {
            event.preventDefault();
            setError(null);
            const { error: authError } = await authClient.sendVerificationEmail({
              email,
              callbackURL: "/dashboard",
            });
            if (authError) {
              setError(authError.message ?? "We couldn't send that email.");
              return;
            }
            setSent(true);
            toast.success("Verification email sent");
          }}
        >
          <Input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-label="Email address"
          />
          <Button type="submit" variant="secondary" className="w-full">
            Resend verification email
          </Button>
        </form>
      )}
      <Button asChild variant="ghost" className="w-full">
        <Link href="/dashboard">I&apos;ll verify later</Link>
      </Button>
    </div>
  );
}
