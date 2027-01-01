"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FieldError, FormError } from "@/components/auth/auth-card";
import { AuthDivider, GoogleButton } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { registerSchema, type RegisterInput } from "@/validations/auth";

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const inviteToken = params.get("invite") ?? undefined;
  const prefillEmail = params.get("email") ?? "";
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      inviteToken,
      acceptTerms: true,
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    const { error: authError } = await authClient.signUp.email({
      name: values.fullName,
      email: values.email,
      password: values.password,
      callbackURL: "/dashboard",
    });

    if (authError) {
      setError(
        authError.status === 422
          ? "That email is already registered. Try signing in instead."
          : (authError.message ?? "We couldn't create your account. Please try again."),
      );
      return;
    }

    toast.success("Account created — a verification email is on its way.");
    startTransition(() => {
      router.push(values.inviteToken ? `/connect-partner?invite=${values.inviteToken}` : "/onboarding");
      router.refresh();
    });
  });

  return (
    <div className="space-y-4">
      <GoogleButton label="Sign up with Google" callbackURL="/onboarding" />
      <AuthDivider />
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormError message={error} />
        {inviteToken && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-[12.5px] text-rose-800 dark:border-rose-300/20 dark:bg-rose-300/5 dark:text-rose-200">
            You were invited to a private room. Create your account to see the request.
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="fullName">Full name</Label>
          <Input id="fullName" autoComplete="name" placeholder="Aarav Mehta" {...form.register("fullName")} />
          <FieldError message={form.formState.errors.fullName?.message} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            defaultValue={prefillEmail}
            {...form.register("email")}
          />
          <FieldError message={form.formState.errors.email?.message} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete="new-password" {...form.register("password")} />
            <FieldError message={form.formState.errors.password?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <Input id="confirmPassword" type="password" autoComplete="new-password" {...form.register("confirmPassword")} />
            <FieldError message={form.formState.errors.confirmPassword?.message} />
          </div>
        </div>
        <p className="text-[11.5px] leading-relaxed text-muted">
          At least 8 characters, with a letter and a number. Your partner will never be able to see this password — or your
          private pages.
        </p>
        <label className="flex items-start gap-2 text-[12.5px] leading-relaxed text-muted">
          <input
            type="checkbox"
            className="mt-0.5 size-4 rounded border-[var(--line)] accent-deeprose"
            {...form.register("acceptTerms")}
          />
          <span>
            I agree to the{" "}
            <a href="/terms" className="text-deeprose underline dark:text-rose-200">
              terms
            </a>{" "}
            and{" "}
            <a href="/privacy" className="text-deeprose underline dark:text-rose-200">
              privacy policy
            </a>
            .
          </span>
        </label>
        <FieldError message={form.formState.errors.acceptTerms?.message} />
        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting || pending}>
          {(form.formState.isSubmitting || pending) && <Loader2 className="size-4 animate-spin" />}
          Create my account
        </Button>
      </form>
    </div>
  );
}
