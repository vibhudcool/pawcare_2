import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/register-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Create your room" };

export default function RegisterPage() {
  return (
    <AuthCard
      title="Start your story"
      description="Two minutes now, a lifetime of pages later."
      footer={
        <>
          Already have a room?{" "}
          <Link href="/login" className="font-medium text-deeprose hover:underline dark:text-rose-200">
            Sign in
          </Link>
        </>
      }
    >
      <Suspense fallback={<Skeleton className="h-80" />}>
        <RegisterForm />
      </Suspense>
    </AuthCard>
  );
}
