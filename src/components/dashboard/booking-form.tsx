"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Award,
  Banknote,
  CalendarClock,
  Check,
  CreditCard,
  Loader2,
  MapPin,
  ShieldCheck,
  Star,
  Stethoscope,
} from "lucide-react";
import { toast } from "sonner";
import {
  bookingFormSchema,
  type BookingFormInput,
} from "@/lib/validations/appointment";
import { createAppointment } from "@/app/actions/appointments";
import {
  GROOMING_PACKAGES,
  VETERINARY_SERVICE,
} from "@/lib/constants";
import { todayString } from "@/lib/serialize";
import type { AppointmentDTO, DoctorDTO, DoctorSlotGroup } from "@/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader } from "@/components/shared/page-header";
import { SlotPicker } from "@/components/dashboard/slot-picker";
import { PayOnlineButton } from "@/components/dashboard/pay-online-button";

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5 text-amber-400">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={cn(
            "h-3.5 w-3.5",
            i < Math.round(rating) ? "fill-current" : "fill-muted text-muted"
          )}
        />
      ))}
    </span>
  );
}

function DoctorCard({
  doctor,
  selected,
  onSelect,
}: {
  doctor: DoctorDTO;
  selected: boolean;
  onSelect: () => void;
}) {
  const place = [doctor.city, doctor.state].filter(Boolean).join(", ");
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "relative flex items-start gap-3 rounded-2xl border bg-card p-4 text-left transition-all",
        selected
          ? "border-primary bg-primary/5 ring-2 ring-primary/25"
          : "border-border hover:border-primary/50 hover:bg-secondary/50"
      )}
    >
      <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-secondary">
        {doctor.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={doctor.image}
            alt={doctor.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-primary">
            <Stethoscope className="h-6 w-6" />
          </span>
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-bold text-foreground">
            {doctor.name}
          </span>
          <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-secondary-foreground">
            {doctor.doctorId}
          </span>
        </span>
        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
          {doctor.qualification}
        </span>
        <span className="mt-0.5 block text-xs font-semibold text-primary">
          {doctor.specialty} · {doctor.experienceYears} yrs
        </span>
        {place && (
          <span className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
            <MapPin className="h-3 w-3" />
            {place}
          </span>
        )}
        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="flex items-center gap-1.5">
            <Stars rating={doctor.rating} />
            <span className="text-[11px] text-muted-foreground">
              {doctor.ratingCount > 0
                ? `${doctor.rating} (${doctor.ratingCount})`
                : "New"}
            </span>
          </span>
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Award className="h-3 w-3 text-accent" />
            {doctor.certificateCount} certificate
            {doctor.certificateCount === 1 ? "" : "s"}
          </span>
        </span>
      </span>

      {doctor.nearbyScore > 0 && (
        <span className="absolute -top-2 right-3 rounded-full bg-primary px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-primary-foreground shadow-soft">
          Nearby
        </span>
      )}
      {selected && (
        <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Check className="h-3 w-3" />
        </span>
      )}
    </button>
  );
}

export function BookingForm({
  pets,
  doctors,
  slotsByDoctor,
  initialPackage,
}: {
  pets: { id: string; name: string; type: string }[];
  doctors: DoctorDTO[];
  slotsByDoctor: Record<string, DoctorSlotGroup[]>;
  initialPackage?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [booked, setBooked] = React.useState<AppointmentDTO | null>(null);

  const form = useForm<BookingFormInput>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: {
      petId: "",
      packageId: initialPackage ?? "",
      appointmentDate: "",
      timeSlot: "",
      doctorId: "",
      slotId: "",
      paymentMethod: "cod",
      notes: "",
    },
  });

  const selectedPackageId = form.watch("packageId");
  const isVeterinary = selectedPackageId === VETERINARY_SERVICE.id;
  const today = todayString();
  const selectedDoctorId = form.watch("doctorId");

  const selectedDoctor = doctors.find((doctor) => doctor.id === selectedDoctorId);
  const price = selectedDoctor
    ? VETERINARY_SERVICE.price
    : GROOMING_PACKAGES.find((pkg) => pkg.id === selectedPackageId)?.price ?? 0;

  function onSubmit(values: BookingFormInput) {
    startTransition(async () => {
      const pkg = GROOMING_PACKAGES.find((p) => p.id === values.packageId);
      const isVet = values.packageId === VETERINARY_SERVICE.id;

      if (isVet && !values.doctorId) {
        toast.error("Please choose a veterinarian for this visit.");
        return;
      }
      if (isVet && !values.slotId) {
        toast.error("Please pick one of the doctor's free slots.");
        return;
      }

      const result = await createAppointment({
        petId: values.petId,
        serviceName: pkg ? pkg.name : VETERINARY_SERVICE.name,
        appointmentType: pkg ? "grooming" : "veterinary",
        appointmentDate: values.appointmentDate,
        timeSlot: values.timeSlot,
        doctorId: isVet ? values.doctorId : "",
        slotId: isVet ? values.slotId : "",
        paymentMethod: values.paymentMethod,
        notes: values.notes,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      if (values.paymentMethod === "razorpay") {
        setBooked(result.data ?? null);
        return;
      }

      toast.success("Appointment booked! It is now pending confirmation.");
      router.push("/dashboard/appointments");
      router.refresh();
    });
  }

  const serviceOptions = [
    ...GROOMING_PACKAGES.map((pkg) => ({
      id: pkg.id,
      name: pkg.name,
      price: pkg.price,
      duration: pkg.duration,
      icon: pkg.icon,
    })),
    {
      id: VETERINARY_SERVICE.id,
      name: VETERINARY_SERVICE.name,
      price: VETERINARY_SERVICE.price,
      duration: VETERINARY_SERVICE.duration,
      icon: VETERINARY_SERVICE.icon,
    },
  ];

  // Razorpay bookings finish with a payment step.
  if (booked) {
    return (
      <div className="mx-auto max-w-lg">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Check className="text-primary" />
              Appointment booked
            </CardTitle>
            <CardDescription>
              {booked.serviceName} for {booked.petName} on {booked.appointmentDate}{" "}
              at {booked.timeSlot}. Pay online now to confirm your slot
              {booked.doctorName ? ` with ${booked.doctorName}` : ""}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-secondary/60 px-4 py-3">
              <span className="text-sm text-muted-foreground">Amount due</span>
              <span className="font-display text-xl font-extrabold text-foreground">
                ₹{booked.amount ?? price}
              </span>
            </div>
            <PayOnlineButton
              appointmentId={booked.id}
              amount={booked.amount ?? price}
              className="w-full"
            />
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                router.push("/dashboard/appointments");
                router.refresh();
              }}
            >
              Pay later from My Appointments
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Book Appointment"
        description="Choose your pet, pick a service and reserve a time slot."
      />

      <Card className="mx-auto max-w-3xl">
        <CardHeader>
          <CardTitle>Appointment details</CardTitle>
          <CardDescription>
            All fields are required except the notes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Pet */}
            <div className="space-y-1.5">
              <Label>Select your pet</Label>
              <Select
                value={form.watch("petId")}
                onValueChange={(value) => form.setValue("petId", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a pet" />
                </SelectTrigger>
                <SelectContent>
                  {pets.map((pet) => (
                    <SelectItem key={pet.id} value={pet.id}>
                      {pet.name} ({pet.type})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.petId && (
                <p className="text-xs font-medium text-destructive">
                  {form.formState.errors.petId.message}
                </p>
              )}
            </div>

            {/* Service */}
            <div className="space-y-2">
              <Label>Choose a service</Label>
              <div className="grid gap-3 sm:grid-cols-2">
                {serviceOptions.map((option) => {
                  const selected = selectedPackageId === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() =>
                        form.setValue("packageId", option.id, {
                          shouldValidate: true,
                        })
                      }
                      className={cn(
                        "relative flex items-start gap-3 rounded-2xl border bg-card p-4 text-left transition-all",
                        selected
                          ? "border-primary bg-primary/5 ring-2 ring-primary/25"
                          : "border-border hover:border-primary/50 hover:bg-secondary/50"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                          selected
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-secondary-foreground"
                        )}
                      >
                        <option.icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-foreground">
                          {option.name}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          ₹{option.price} · {option.duration}
                        </span>
                      </span>
                      {selected && (
                        <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {form.formState.errors.packageId && (
                <p className="text-xs font-medium text-destructive">
                  {form.formState.errors.packageId.message}
                </p>
              )}
            </div>

            {/* Doctor + free slots */}
            {isVeterinary && (
              <>
                <div className="space-y-3">
                  {(() => {
                    const nearby = doctors
                      .filter((doctor) => doctor.nearbyScore > 0)
                      .sort(
                        (a, b) =>
                          b.nearbyScore - a.nearbyScore || b.rating - a.rating
                      );
                    const others = doctors
                      .filter((doctor) => doctor.nearbyScore === 0)
                      .sort((a, b) => b.rating - a.rating);

                    return (
                      <>
                        {nearby.length > 0 && (
                          <div className="space-y-2">
                            <Label className="flex items-center gap-2 text-primary">
                              <MapPin className="h-4 w-4" />
                              Nearby to you
                              <span className="text-xs font-semibold text-muted-foreground">
                                ({nearby.length})
                              </span>
                            </Label>
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              {nearby.map((doctor) => (
                                <DoctorCard
                                  key={doctor.id}
                                  doctor={doctor}
                                  selected={selectedDoctorId === doctor.id}
                                  onSelect={() => {
                                    form.setValue("doctorId", doctor.id);
                                    form.setValue("slotId", "");
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="space-y-2">
                          <Label className="flex items-center gap-2 text-muted-foreground">
                            {nearby.length > 0
                              ? "All other doctors"
                              : "Choose your veterinarian"}
                            <span className="text-xs font-semibold">
                              ({others.length})
                            </span>
                          </Label>
                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {others.map((doctor) => (
                              <DoctorCard
                                key={doctor.id}
                                doctor={doctor}
                                selected={selectedDoctorId === doctor.id}
                                onSelect={() => {
                                  form.setValue("doctorId", doctor.id);
                                  form.setValue("slotId", "");
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>

                {selectedDoctor && (
                  <div className="space-y-2 rounded-2xl border border-border bg-secondary/40 p-4">
                    <Label className="flex items-center gap-2">
                      <CalendarClock className="h-4 w-4 text-primary" />
                      Free slots · {selectedDoctor.name}
                    </Label>
                    <SlotPicker
                      groups={slotsByDoctor[selectedDoctor.id] ?? []}
                      selectedSlotId={form.watch("slotId") ?? ""}
                      onSelect={(slotId) => {
                        const group = (slotsByDoctor[selectedDoctor.id] ?? []).find(
                          (item) =>
                            item.slots.some((slot) => slot.id === slotId)
                        );
                        const slot = group?.slots.find((item) => item.id === slotId);
                        form.setValue("slotId", slotId);
                        if (slot) {
                          form.setValue("timeSlot", slot.time);
                          form.setValue("appointmentDate", slot.date);
                        }
                      }}
                    />
                    {form.formState.errors.slotId && (
                      <p className="text-xs font-medium text-destructive">
                        {form.formState.errors.slotId.message}
                      </p>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Date + time (grooming) */}
            {!isVeterinary && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="appointment-date">Appointment date</Label>
                  <Input
                    id="appointment-date"
                    type="date"
                    min={today}
                    {...form.register("appointmentDate")}
                  />
                  {form.formState.errors.appointmentDate && (
                    <p className="text-xs font-medium text-destructive">
                      {form.formState.errors.appointmentDate.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>Time slot</Label>
                  <Select
                    value={form.watch("timeSlot")}
                    onValueChange={(value) => form.setValue("timeSlot", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a time" />
                    </SelectTrigger>
                    <SelectContent>
                      {["09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM"].map(
                        (slot) => (
                          <SelectItem key={slot} value={slot}>
                            {slot}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                  {form.formState.errors.timeSlot && (
                    <p className="text-xs font-medium text-destructive">
                      {form.formState.errors.timeSlot.message}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Payment */}
            <div className="space-y-2">
              <Label>How would you like to pay?</Label>
              <div className="grid gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      value: "razorpay",
                      title: "Pay online",
                      description: "UPI, cards & netbanking via Razorpay",
                      icon: CreditCard,
                    },
                    {
                      value: "cod",
                      title: "Cash / Pay at store",
                      description: "Pay after the grooming or vet visit",
                      icon: Banknote,
                    },
                  ] as const
                ).map((option) => {
                  const selected = form.watch("paymentMethod") === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => form.setValue("paymentMethod", option.value)}
                      className={cn(
                        "flex items-start gap-3 rounded-2xl border bg-card p-4 text-left transition-all",
                        selected
                          ? "border-primary bg-primary/5 ring-2 ring-primary/25"
                          : "border-border hover:border-primary/50 hover:bg-secondary/50"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                          selected
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-secondary-foreground"
                        )}
                      >
                        <option.icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold text-foreground">
                          {option.title}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {option.description}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">
                Total: <span className="font-bold text-foreground">₹{price}</span>{" "}
                · you can also pay later from My Appointments.
              </p>
              <p className="flex items-center gap-1.5 rounded-lg bg-accent/10 px-3 py-2 text-xs font-semibold text-accent">
                <ShieldCheck className="h-3.5 w-3.5" />
                Razorpay test mode — no real money is charged.
              </p>
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <Label htmlFor="notes">Additional notes (optional)</Label>
              <Textarea
                id="notes"
                placeholder="Anything we should know about your pet — behaviour, allergies, preferred products…"
                {...form.register("notes")}
              />
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              {pending ? "Booking…" : `Confirm booking · ₹${price}`}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
