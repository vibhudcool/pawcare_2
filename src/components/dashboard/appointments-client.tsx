"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Eye,
  Inbox,
  MessageSquareHeart,
  Plus,
  Stethoscope,
  Video,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  cancelAppointment,
  rescheduleAppointment,
} from "@/app/actions/appointments";
import { listDoctorFreeSlots } from "@/app/actions/slots";
import type { AppointmentDTO, DoctorSlotGroup } from "@/types";
import { TIME_SLOTS } from "@/lib/constants";
import { todayString } from "@/lib/serialize";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AppointmentStatusBadge } from "@/components/shared/status-badge";
import { PayOnlineButton } from "@/components/dashboard/pay-online-button";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { FeedbackDialog } from "@/components/dashboard/feedback-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";


function AppointmentRow({
  appointment,
  reviewed,
  onView,
  onCancel,
  onFeedback,
  onReschedule,
}: {
  appointment: AppointmentDTO;
  reviewed: boolean;
  onView: () => void;
  onCancel: () => void;
  onFeedback: () => void;
  onReschedule: () => void;
}) {
  const expired = appointment.status === "cancelled" && appointment.autoCancelled;
  // Payment can only be taken while the visit is still going ahead.
  const canPay =
    (appointment.status === "pending" ||
      appointment.status === "confirmed" ||
      appointment.status === "in_progress") &&
    appointment.paymentMethod === "razorpay" &&
    appointment.paymentStatus === "pending";
  const canCancel =
    appointment.status === "pending" ||
    appointment.status === "confirmed" ||
    appointment.status === "in_progress";

  return (
    <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/25 text-burgundy">
          <CalendarDays className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-foreground">
            {appointment.petName ?? "Pet"}
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {appointment.serviceName}
          </p>
          {appointment.appointmentType === "veterinary" &&
          appointment.doctorName ? (
            <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-burgundy">
              <Stethoscope className="h-3.5 w-3.5" />
              {appointment.doctorName}
            </p>
          ) : null}
          <div className="mt-1 flex flex-wrap gap-1">
            <Badge variant="outline">
              {appointment.appointmentType === "veterinary"
                ? "Veterinary"
                : "Grooming"}
            </Badge>
            {appointment.mode === "video" && (
              <Badge className="border-transparent bg-secondary/40 text-burgundy">
                <Video className="h-3 w-3" />
                Video call
              </Badge>
            )}
            {appointment.paymentMethod === "razorpay" &&
              appointment.paymentStatus === "paid" && (
                <Badge variant="success">Paid</Badge>
              )}
            {appointment.paymentMethod === "razorpay" &&
              appointment.paymentStatus === "pending" &&
              (canPay ? (
                <Badge variant="warning">Payment due</Badge>
              ) : (
                <Badge variant="outline">Payment not taken</Badge>
              ))}
            {appointment.paymentMethod === "cod" && (
              <Badge variant="outline">Pay at store</Badge>
            )}
            {expired && <Badge variant="warning">Not confirmed in time</Badge>}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 pl-14 sm:pl-0">
        <div className="mr-1 text-right">
          <p className="text-sm font-semibold text-foreground">
            {formatDate(appointment.appointmentDate)}
          </p>
          <p className="text-xs text-muted-foreground">{appointment.timeSlot}</p>
        </div>
        <AppointmentStatusBadge
          status={appointment.status}
          autoCancelled={appointment.autoCancelled}
        />
        <div className="flex gap-1">
          {appointment.mode === "video" &&
            (appointment.status === "confirmed" ||
              appointment.status === "completed") && (
              <Button asChild variant="ghost" size="icon" aria-label="Join video call">
                <Link href={`/consultation/${appointment.id}`}>
                  <Video />
                </Link>
              </Button>
            )}
          {canPay && (
            <PayOnlineButton
              appointmentId={appointment.id}
              amount={appointment.amount ?? 0}
              className="h-9 px-3 text-xs"
            />
          )}
          {appointment.status === "completed" && !reviewed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onFeedback}
              aria-label="Leave feedback"
              className="text-burgundy hover:text-burgundy"
            >
              <MessageSquareHeart />
            </Button>
          )}
          {canCancel && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onReschedule}
              aria-label="Reschedule appointment"
            >
              <CalendarDays />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={onView} aria-label="View details">
            <Eye />
          </Button>
          {canCancel && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onCancel}
              aria-label="Cancel appointment"
              className="text-muted-foreground hover:text-destructive"
            >
              <XCircle />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

export function AppointmentsClient({
  upcoming,
  others,
  expired,
  reviewedIds,
  feedbackAppointment,
}: {
  upcoming: AppointmentDTO[];
  others: AppointmentDTO[];
  expired: AppointmentDTO[];
  reviewedIds: Set<string>;
  feedbackAppointment?: AppointmentDTO | null;
}) {
  const router = useRouter();
  const [viewing, setViewing] = React.useState<AppointmentDTO | null>(null);
  const [cancelling, setCancelling] = React.useState<AppointmentDTO | null>(null);
  const [rescheduling, setRescheduling] = React.useState<AppointmentDTO | null>(
    null
  );
  const [rescheduleDate, setRescheduleDate] = React.useState("");
  const [rescheduleTime, setRescheduleTime] = React.useState("");
  const [rescheduleSlotId, setRescheduleSlotId] = React.useState("");
  const [slotGroups, setSlotGroups] = React.useState<DoctorSlotGroup[]>([]);
  const [openSlotDate, setOpenSlotDate] = React.useState<string | null>(null);
  const [reviewing, setReviewing] = React.useState<AppointmentDTO | null>(
    feedbackAppointment ?? null
  );
  const [pending, startTransition] = React.useTransition();

  // Opening the dialog loads the doctor's free slots when this is a vet visit.
  React.useEffect(() => {
    if (!rescheduling) return;
    setRescheduleDate(rescheduling.appointmentDate);
    setRescheduleTime(rescheduling.timeSlot);
    setRescheduleSlotId("");
    setOpenSlotDate(null);
    setSlotGroups([]);
    if (rescheduling.doctorId) {
      listDoctorFreeSlots(rescheduling.doctorId).then((result) => {
        if (result.success && result.data) {
          setSlotGroups(result.data);
          setOpenSlotDate(result.data[0]?.date ?? null);
        }
      });
    }
  }, [rescheduling]);

  function handleReschedule() {
    if (!rescheduling) return;
    startTransition(async () => {
      const result = await rescheduleAppointment(rescheduling.id, {
        appointmentDate: rescheduleDate,
        timeSlot: rescheduleTime,
        doctorId: rescheduling.doctorId ?? "",
        slotId: rescheduleSlotId,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Appointment rescheduled.");
      setRescheduling(null);
      router.refresh();
    });
  }

  function handleCancel() {
    if (!cancelling) return;
    const appointment = cancelling;
    startTransition(async () => {
      const result = await cancelAppointment(appointment.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Appointment cancelled.");
      setCancelling(null);
      router.refresh();
    });
  }

  const total = upcoming.length + others.length;

  return (
    <div className="space-y-7">
      <PageHeader
        title="Appointments"
        description="Track, reschedule or cancel — and pay any visit that is still due."
      >
        <Button asChild>
          <Link href="/dashboard/appointments/new">
            <Plus />
            Book Appointment
          </Link>
        </Button>
      </PageHeader>

      {total === 0 ? (
        <EmptyState
          icon={Inbox}
          title="Nothing booked yet"
          description="Book a grooming session or a vet visit and it lands right here."
          action={
            <Button asChild>
              <Link href="/dashboard/appointments/new">
                <Plus />
                Book your first appointment
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          {expired.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
              <p className="text-sm font-semibold text-foreground">
                {expired.length === 1
                  ? "One appointment wasn't confirmed in time"
                  : `${expired.length} appointments weren't confirmed in time`}
              </p>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {expired.map((a) => (
                  <li key={a.id}>
                    {a.serviceName} for {a.petName ?? "your pet"} on{" "}
                    {formatDate(a.appointmentDate)} at {a.timeSlot} was
                    cancelled automatically. Please book again.
                  </li>
                ))}
              </ul>
              <Button asChild size="sm" className="mt-3">
                <Link href="/dashboard/appointments/new">
                  <Plus />
                  Book again
                </Link>
              </Button>
            </div>
          )}

          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Upcoming ({upcoming.length})
            </h2>
            {upcoming.length === 0 ? (
              <p className="rounded-xl bg-secondary/60 px-4 py-5 text-center text-sm text-muted-foreground">
                Nothing scheduled right now.
              </p>
            ) : (
              upcoming.map((a) => (
                <AppointmentRow
                  key={a.id}
                  appointment={a}
                  reviewed={reviewedIds.has(a.id)}
                  onView={() => setViewing(a)}
                  onCancel={() => setCancelling(a)}
                  onFeedback={() => setReviewing(a)}
                  onReschedule={() => setRescheduling(a)}
                />
              ))
            )}
          </section>

          {others.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Past & cancelled ({others.length})
              </h2>
              {others.map((a) => (
                <AppointmentRow
                  key={a.id}
                  appointment={a}
                  reviewed={reviewedIds.has(a.id)}
                  onView={() => setViewing(a)}
                  onCancel={() => setCancelling(a)}
                  onFeedback={() => setReviewing(a)}
                  onReschedule={() => setRescheduling(a)}
                />
              ))}
            </section>
          )}
        </>
      )}

      {/* Details dialog */}
      <Dialog
        open={viewing !== null}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Appointment details</DialogTitle>
            <DialogDescription>
              Booked on {viewing ? formatDate(viewing.createdAt.slice(0, 10)) : ""}
            </DialogDescription>
          </DialogHeader>
          {viewing && (
            <dl className="space-y-3 text-sm">
              {[
                ["Pet", viewing.petName ?? "—"],
                ["Service", viewing.serviceName],
                [
                  "Type",
                  viewing.appointmentType === "veterinary"
                    ? "Veterinary"
                    : "Grooming",
                ],
                ["Veterinarian", viewing.doctorName || "—"],
                ["Mode", viewing.mode === "video" ? "Video call" : "In clinic"],
                ["Date", formatDate(viewing.appointmentDate)],
                ["Time slot", viewing.timeSlot],
                [
                  "Payment",
                  viewing.paymentMethod === "razorpay"
                    ? viewing.paymentStatus === "paid"
                      ? `Paid online (₹${viewing.amount ?? 0})`
                      : viewing.status === "pending" ||
                        viewing.status === "confirmed"
                      ? `Online payment due (₹${viewing.amount ?? 0})`
                      : "Payment closed"
                    : "Pay at store",
                ],
                ["Status", undefined],
              ].map(([label, value]) => (
                <div key={label as string} className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-semibold text-foreground">
                    {label === "Status" ? (
                      <AppointmentStatusBadge
                        status={viewing.status}
                        autoCancelled={viewing.autoCancelled}
                      />
                    ) : (
                      value
                    )}
                  </dd>
                </div>
              ))}
              {viewing.notes && (
                <div className="rounded-xl bg-secondary/60 px-4 py-3">
                  <p className="mb-1 text-xs font-semibold text-muted-foreground">
                    Notes
                  </p>
                  <p className="whitespace-pre-wrap text-foreground">
                    {viewing.notes}
                  </p>
                </div>
              )}
            </dl>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewing(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel confirmation */}
      <Dialog
        open={cancelling !== null}
        onOpenChange={(open) => {
          if (!open) setCancelling(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this appointment?</DialogTitle>
            <DialogDescription>
              {cancelling?.petName} &middot; {cancelling?.serviceName} on{" "}
              {cancelling && formatDate(cancelling.appointmentDate)} at{" "}
              {cancelling?.timeSlot}. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelling(null)}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancel}
              disabled={pending}
            >
              <XCircle />
              {pending ? "Cancelling…" : "Yes, cancel it"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reschedule dialog */}
      <Dialog
        open={rescheduling !== null}
        onOpenChange={(open) => {
          if (!open) setRescheduling(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Reschedule appointment</DialogTitle>
            <DialogDescription>
              {rescheduling?.petName} &middot; {rescheduling?.serviceName}. Pick a
              new slot — your current one is released automatically.
            </DialogDescription>
          </DialogHeader>
          {rescheduling?.doctorId ? (
            <div className="space-y-3">
              {slotGroups.length === 0 ? (
                <p className="rounded-lg bg-secondary/60 px-4 py-5 text-center text-sm text-muted-foreground">
                  No free slots for this veterinarian at the moment.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {slotGroups.map((group) => (
                      <button
                        key={group.date}
                        type="button"
                        onClick={() => setOpenSlotDate(group.date)}
                        className={
                          openSlotDate === group.date
                            ? "border-burgundy bg-secondary/60 px-3 py-1.5 text-xs font-bold text-burgundy"
                            : "border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground"
                        }
                      >
                        {formatDate(group.date)}
                      </button>
                    ))}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {slotGroups
                      .filter((group) => group.date === openSlotDate)
                      .flatMap((group) => group.slots)
                      .map((slot) => (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => {
                            setRescheduleSlotId(slot.id);
                            setRescheduleDate(slot.date);
                            setRescheduleTime(slot.time);
                          }}
                          className={
                            rescheduleSlotId === slot.id
                              ? "border-burgundy bg-secondary/60 px-3 py-2 text-left text-sm font-bold text-burgundy"
                              : "border border-border px-3 py-2 text-left text-sm hover:bg-muted"
                          }
                        >
                          {slot.time}
                          <span className="ml-2 text-[10px] font-semibold uppercase text-muted-foreground">
                            {slot.mode === "video" ? "Video" : "In clinic"}
                          </span>
                        </button>
                      ))}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="resched-date"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  New date
                </label>
                <input
                  id="resched-date"
                  type="date"
                  min={todayString()}
                  value={rescheduleDate}
                  onChange={(event) => setRescheduleDate(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="resched-time"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  New time
                </label>
                <select
                  id="resched-time"
                  value={rescheduleTime}
                  onChange={(event) => setRescheduleTime(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRescheduling(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleReschedule}
              disabled={
                pending ||
                !rescheduleDate ||
                !rescheduleTime ||
                Boolean(rescheduling?.doctorId && !rescheduleSlotId)
              }
            >
              Confirm new slot
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Feedback dialog */}
      {reviewing && (
        <FeedbackDialog appointment={reviewing} onClose={() => setReviewing(null)} />
      )}
    </div>
  );
}
