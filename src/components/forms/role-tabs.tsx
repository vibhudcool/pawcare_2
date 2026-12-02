"use client";

import { PawPrint, Shield, Stethoscope } from "lucide-react";
import { cn } from "@/lib/utils";

export type AuthRole = "patient" | "vet" | "admin";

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
    hint: "Book grooming and vet visits for your pet, track slots and pay online or at the store.",
  },
  {
    value: "vet",
    label: "Vet",
    icon: Stethoscope,
    hint: "Use the email listed in VET_EMAILS to confirm appointments, manage free slots and your certificates.",
  },
  {
    value: "admin",
    label: "Admin",
    icon: Shield,
    hint: "Use the admin email from ADMIN_EMAIL to manage users, doctors and every appointment.",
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
        className="grid grid-cols-3 gap-1 rounded-2xl border border-border bg-secondary/60 p-1"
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
                ? "bg-card text-primary shadow-soft"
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
