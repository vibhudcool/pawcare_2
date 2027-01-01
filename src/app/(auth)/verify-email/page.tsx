import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { VerifyEmailClient } from "@/components/auth/verify-email-client";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Verify your email" };

export default function VerifyEmailPage() {
  return (
    <AuthCard
      title="Confirm your email"
      description="Verified addresses are how your partner finds you — and how we keep impersonation out."
    >
      <Suspense fallback={<Skeleton className="h-48" />}>
        <VerifyEmailClient />
      </Suspense>
    </AuthCard>
  );
}
