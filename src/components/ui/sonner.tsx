"use client";

import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      position="top-center"
      toastOptions={{
        classNames: {
          toast:
            "!rounded-2xl !border !border-[var(--line)] !bg-[var(--surface)] !text-ink !shadow-lift !font-sans",
          description: "!text-muted",
          actionButton: "!bg-deeprose !text-white !rounded-full",
        },
      }}
    />
  );
}
