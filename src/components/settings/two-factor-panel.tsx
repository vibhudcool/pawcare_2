"use client";

import { Check, Copy, KeyRound, Loader2, ShieldCheck, ShieldOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

/**
 * Two-factor authentication for administrators and members who want it.
 * Uses Better Auth's reviewed TOTP implementation — no custom crypto.
 */
export function TwoFactorPanel({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  const secret = totpUri ? new URL(totpUri).searchParams.get("secret") : null;

  const begin = () => {
    startTransition(async () => {
      const result = await authClient.twoFactor.enable({ password });
      if (result.error) {
        toast.error(result.error.message ?? "Two-factor could not be started.");
        return;
      }
      const payload = result.data as { method?: string; totpURI?: string; backupCodes?: string[] } | null;
      setTotpUri(payload?.totpURI ?? null);
      setBackupCodes(payload?.backupCodes ?? []);
      toast.success("Scan the code, then confirm with a 6-digit code");
    });
  };

  const confirm = () => {
    startTransition(async () => {
      const result = await authClient.twoFactor.verifyTotp({ code });
      if (result.error) {
        toast.error(result.error.message ?? "That code did not match.");
        return;
      }
      toast.success("Two-factor authentication is on");
      setTotpUri(null);
      setBackupCodes([]);
      setCode("");
      setPassword("");
      router.refresh();
    });
  };

  const disable = () => {
    startTransition(async () => {
      const result = await authClient.twoFactor.disable({ password });
      if (result.error) {
        toast.error(result.error.message ?? "Two-factor could not be disabled.");
        return;
      }
      toast.success("Two-factor authentication is off");
      setPassword("");
      router.refresh();
    });
  };

  return (
    <section className="surface-card p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--elevated)] text-deeprose dark:text-rose-200">
          <KeyRound className="size-4" />
        </span>
        <div>
          <h2 className="display text-base font-semibold text-ink">Two-factor authentication</h2>
          <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
            Required for admins, available to everyone. A stolen password alone will never be enough.
          </p>
        </div>
        <span className="ml-auto">
          {enabled ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
              <ShieldCheck className="size-3" /> On
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
              <ShieldOff className="size-3" /> Off
            </span>
          )}
        </span>
      </div>

      <div className="mt-4 space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="2fa-password">Confirm with your password</Label>
          <Input
            id="2fa-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            className="max-w-sm"
          />
        </div>

        {!enabled && !totpUri && (
          <Button size="sm" disabled={pending || !password} onClick={begin}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />} Set up two-factor
          </Button>
        )}

        {totpUri && (
          <div className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--elevated)]/60 p-4">
            <p className="text-[12.5px] text-ink">
              Add this account to your authenticator app, then confirm with the 6-digit code it shows.
            </p>
            {secret && (
              <div className="flex flex-wrap items-center gap-2">
                <code className="rounded-lg bg-[var(--surface)] px-2 py-1 font-mono text-[12px] text-ink">{secret}</code>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    void navigator.clipboard.writeText(secret);
                    toast.success("Secret copied");
                  }}
                >
                  <Copy className="size-3.5" /> Copy
                </Button>
              </div>
            )}
            <p className="text-[11px] text-muted">
              Or paste this URI into your app: <span className="break-all font-mono">{totpUri}</span>
            </p>
            {backupCodes.length > 0 && (
              <div>
                <p className="text-[11.5px] font-medium text-ink">Backup codes — save these somewhere safe</p>
                <div className="mt-1 grid grid-cols-2 gap-1 font-mono text-[11.5px] text-muted sm:grid-cols-4">
                  {backupCodes.map((backupCode) => (
                    <span key={backupCode} className="rounded bg-[var(--surface)] px-1.5 py-0.5">
                      {backupCode}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-end gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="2fa-code">6-digit code</Label>
                <Input
                  id="2fa-code"
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  className="max-w-[9rem] font-mono"
                />
              </div>
              <Button size="sm" disabled={pending || code.length !== 6} onClick={confirm}>
                {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Confirm
              </Button>
            </div>
          </div>
        )}

        {enabled && (
          <Button size="sm" variant="secondary" disabled={pending || !password} onClick={disable}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <ShieldOff className="size-4" />} Turn off two-factor
          </Button>
        )}
      </div>
    </section>
  );
}
