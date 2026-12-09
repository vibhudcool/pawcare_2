"use client";

import { PawPrint, Scissors, Shield, Stethoscope } from "lucide-react";
import { cn } from "@/lib/utils";

export type AuthRole = "patient" | "vet" | "groomer" | "admin";

const ROLES: {
  value: AuthRole;
  label: string;
  icon: typeof PawPrint;
  hint: string;
}[] = [
  {
    value: "patient",
    label: "Patient",
    icon: PawPrint,
    hint: "Book grooming and vet visits, follow reminders and keep your pet's records in one place.",
  },
  {
    value: "vet",
    label: "Vet",
    icon: Stethoscope,
    hint: "Sign in with the email in VET_EMAILS to confirm visits, open slots and manage certificates.",
  },
  {
    value: "groomer",
    label: "Groomer",
    icon: Scissors,
    hint: "Sign in with the email in GROOMER_EMAILS to see your assigned visits and write up grooming records.",
  },
  {
    value: "admin",
    label: "Admin",
    icon: Shield,
    hint: "Sign in with the email in ADMIN_EMAIL to manage users, services and every booking.",
  },
];

export function RoleTabs({
  value,
  onChange,
}: {
  value: AuthRole;
  onChange: (role: AuthRole) => void;
}) {
  const active = ROLES.find((role) => role.value === value) ?? ROLES[0];

  return (
    <div className="space-y-3">
      <div
        className="grid grid-cols-4 gap-1 rounded-lg border border-border bg-secondary/60 p-1"
        role="tablist"
        aria-label="Choose your role"
      >
        {ROLES.map((role) => (
          <button
            key={role.value}
            type="button"
            role="tab"
            aria-selected={value === role.value}
            onClick={() => onChange(role.value)}
            className={cn(
              "flex flex-col items-center gap-1 rounded-xl px-2 py-2.5 text-xs font-bold transition-all",
              value === role.value
                ? "bg-card text-burgundy shadow-soft"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <role.icon className="h-4 w-4" />
            {role.label}
          </button>
        ))}
      </div>
      <p className="rounded-xl bg-secondary/50 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
        {active.hint}
      </p>
    </div>
  );
}
