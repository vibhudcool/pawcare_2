import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Account suspended" };

export default function SuspendedPage() {
  return (
    <AuthCard
      title="This account is on hold"
      description="An administrator suspended this account. Your content has not been deleted."
      footer={
        <Link href="/login" className="font-medium text-deeprose hover:underline dark:text-rose-200">
          Back to sign in
        </Link>
      }
    >
      <div className="space-y-4 text-sm leading-relaxed text-muted">
        <p>
          Suspensions are used for abuse, fraud or safety reports. If you believe this is a mistake, contact support and
          include the email address on your account.
        </p>
        <Button asChild variant="secondary" className="w-full">
          <Link href="/about">Read our terms</Link>
        </Button>
      </div>
    </AuthCard>
  );
}
