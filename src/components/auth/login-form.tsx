"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AuthDivider, GoogleButton } from "@/components/auth/google-button";
import { FieldError, FormError } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { loginSchema, type LoginInput } from "@/validations/auth";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(
    params.get("error") === "suspended" ? "This account is suspended. Please contact support." : null,
  );
  const [twoFactor, setTwoFactor] = useState(false);
  const [otp, setOtp] = useState("");
  const [pending, startTransition] = useTransition();

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: true },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    const { data, error: authError } = await authClient.signIn.email({
      email: values.email,
      password: values.password,
      rememberMe: values.remember ?? true,
      callbackURL: "/dashboard",
    });
    if (authError) {
      setError(
        authError.status === 403
          ? "Please verify your email address first — check your inbox for the link."
          : (authError.message ?? "Those details don't match an account."),
      );
      return;
    }
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) {
      setTwoFactor(true);
      return;
    }
    startTransition(() => {
      router.push(params.get("next") ?? "/dashboard");
      router.refresh();
    });
  });

  const verify = async () => {
    setError(null);
    const totp = await authClient.twoFactor.verifyTotp({ code: otp });
    if (totp.error) {
      const fallback = await authClient.twoFactor.verifyOtp({ code: otp });
      if (fallback.error) {
        setError(fallback.error.message ?? "That code didn't work. Try the newest one.");
        return;
      }
    }
    toast.success("Welcome back");
    startTransition(() => {
      router.push("/dashboard");
      router.refresh();
    });
  };

  if (twoFactor) {
    return (
      <div className="space-y-4">
        <FormError message={error} />
        <div className="space-y-1.5">
          <Label htmlFor="otp">Two-factor code</Label>
          <Input
            id="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
            className="text-center text-lg tracking-[0.4em]"
          />
          <p className="text-xs text-muted">Enter the 6-digit code from your authenticator app, or the code we emailed you.</p>
        </div>
        <Button className="w-full" onClick={verify} disabled={otp.length < 6 || pending}>
          {pending && <Loader2 className="size-4 animate-spin" />} Verify and continue
        </Button>
        <Button variant="ghost" className="w-full" onClick={() => setTwoFactor(false)}>
          Use a different account
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <GoogleButton label="Continue with Google" />
      <AuthDivider />
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormError message={error} />
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...form.register("email")} />
          <FieldError message={form.formState.errors.email?.message} />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <a href="/forgot-password" className="text-[12px] text-deeprose hover:underline dark:text-rose-200">
              Forgot password?
            </a>
          </div>
          <Input id="password" type="password" autoComplete="current-password" {...form.register("password")} />
          <FieldError message={form.formState.errors.password?.message} />
        </div>
        <label className="flex items-center gap-2 text-[13px] text-muted">
          <input type="checkbox" className="size-4 rounded border-[var(--line)] accent-deeprose" {...form.register("remember")} />
          Keep me signed in on this device
        </label>
        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting || pending}>
          {(form.formState.isSubmitting || pending) && <Loader2 className="size-4 animate-spin" />}
          Sign in
        </Button>
      </form>
    </div>
  );
}
