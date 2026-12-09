"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Cake,
  PawPrint,
  Ruler,
  Weight,
} from "lucide-react";
import type {
  AppointmentDTO,
  GroomingRecordDTO,
  HealthRecordDTO,
  MeasurementDTO,
  VaccinationDTO,
} from "@/types";
import { cn } from "@/lib/utils";
import { formatDate, formatDateShort } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GenderBadge, AppointmentStatusBadge } from "@/components/shared/status-badge";
import { HealthRecordsClient } from "./health-records-client";
import { GrowthClient } from "./growth-client";
import { GroomingClient } from "./grooming-client";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "health", label: "Health records" },
  { id: "growth", label: "Growth" },
  { id: "grooming", label: "Grooming" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function PetDetailTabs({
  pet,
  role,
  canEditHealth,
  appointments,
  vaccinations,
  healthRecords,
  measurements,
  groomingRecords,
  groomingPets,
  isOwner,
}: {
  pet: {
    id: string;
    name: string;
    type: "Dog" | "Cat" | "Other";
    breed: string;
    age: string;
    gender: "Male" | "Female";
    weight: string;
    image: string;
    createdAt: string;
  };
  role: "admin" | "vet" | "groomer" | "user";
  canEditHealth: boolean;
  appointments: AppointmentDTO[];
  vaccinations: VaccinationDTO[];
  healthRecords: HealthRecordDTO[];
  measurements: MeasurementDTO[];
  groomingRecords: GroomingRecordDTO[];
  groomingPets: { id: string; name: string }[];
  isOwner: boolean;
}) {
  const [tab, setTab] = React.useState<TabId>("overview");

  // Allergies, conditions and medications are stored as health records —
  // surface them together so the owner sees the pet's "at a glance" health.
  const allergiesAndMedications = healthRecords
    .filter((record) =>
      ["allergy", "condition", "medication"].includes(record.type)
    )
    .sort((a, b) => b.recordDate.localeCompare(a.recordDate));

  const details = [
    { icon: PawPrint, label: "Type", value: pet.type },
    { icon: Cake, label: "Age", value: pet.age },
    { icon: Weight, label: "Weight", value: pet.weight },
    { icon: Ruler, label: "Breed", value: pet.breed },
  ];

  return (
    <div className="space-y-7">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-3 mb-3">
          <Link href={role === "user" ? "/dashboard/pets" : "/vet/pets"}>
            <ArrowLeft />
            Back
          </Link>
        </Button>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-secondary">
            {pet.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={pet.image}
                alt={pet.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="font-display text-4xl font-semibold text-burgundy/40">
                {pet.name.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
                {pet.name}
              </h1>
              <GenderBadge gender={pet.gender} />
              <Badge variant="outline">{pet.type}</Badge>
              {role === "vet" && <Badge variant="secondary">Vet view</Badge>}
              {role === "groomer" && <Badge variant="secondary">Groomer view</Badge>}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {pet.breed} · added{" "}
              {formatDateShort(pet.createdAt.slice(0, 10))}
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto border-b border-border">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-3 py-2 text-xs font-bold uppercase tracking-[0.1em] transition-colors",
              tab === item.id
                ? "border-burgundy text-burgundy"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {details.map((item) => (
              <Card key={item.label} className="p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/25 text-burgundy">
                    <item.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">
                      {item.label}
                    </p>
                    <p className="text-sm font-bold text-foreground">
                      {item.value}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Appointments</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {appointments.length === 0 ? (
                  <p className="rounded-xl bg-secondary/60 px-4 py-6 text-center text-sm text-muted-foreground">
                    No appointments for {pet.name} yet.
                  </p>
                ) : (
                  appointments.map((appointment) => (
                    <div
                      key={appointment.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-foreground">
                          {appointment.serviceName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(appointment.appointmentDate)} ·{" "}
                          {appointment.timeSlot}
                          {appointment.doctorName
                            ? ` · ${appointment.doctorName}`
                            : ""}
                        </p>
                      </div>
                      <AppointmentStatusBadge
                        status={appointment.status}
                        autoCancelled={appointment.autoCancelled}
                      />
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Vaccination records</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {vaccinations.length === 0 ? (
                  <p className="rounded-xl bg-secondary/60 px-4 py-6 text-center text-sm text-muted-foreground">
                    No vaccination records for {pet.name} yet.
                  </p>
                ) : (
                  vaccinations.map((vaccination) => (
                    <div
                      key={vaccination.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-foreground">
                          {vaccination.vaccineName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Given {formatDate(vaccination.vaccinationDate)} · next
                          due {formatDate(vaccination.nextDueDate)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Allergies & current medications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {allergiesAndMedications.length === 0 ? (
                <p className="rounded-xl bg-secondary/60 px-4 py-6 text-center text-sm text-muted-foreground">
                  No allergies, conditions or medications recorded for{" "}
                  {pet.name} yet.
                </p>
              ) : (
                allergiesAndMedications.map((record) => (
                  <div
                    key={record.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-foreground">
                        {record.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {record.type === "allergy"
                          ? "Allergy"
                          : record.type === "condition"
                            ? "Condition"
                            : "Medication"}
                        {" · "}recorded {formatDate(record.recordDate)}
                        {record.createdByName
                          ? ` · by ${record.createdByName}`
                          : ""}
                      </p>
                      {record.description && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {record.description}
                        </p>
                      )}
                    </div>
                    {record.nextDueDate && (
                      <Badge variant="outline" className="shrink-0">
                        Next {formatDateShort(record.nextDueDate)}
                      </Badge>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "health" && (
        <HealthRecordsClient
          petId={pet.id}
          petName={pet.name}
          records={healthRecords}
          canEdit={canEditHealth}
        />
      )}

      {tab === "growth" && isOwner && (
        <GrowthClient
          petId={pet.id}
          petName={pet.name}
          measurements={measurements}
        />
      )}
      {tab === "growth" && !isOwner && (
        <Card>
          <CardContent className="pt-6">
            <GrowthClient
              petId={pet.id}
              petName={pet.name}
              measurements={measurements}
            />
          </CardContent>
        </Card>
      )}

      {tab === "grooming" && (
        <GroomingClient
          records={groomingRecords}
          pets={groomingPets}
          canEdit={role === "groomer" || role === "admin"}
          isOwner={isOwner}
        />
      )}
    </div>
  );
}
