import { redirect } from "next/navigation";
import Link from "next/link";
import { CreditCard, Inbox, Wallet } from "lucide-react";
import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { requireUser } from "@/lib/session";
import { toAppointmentDTO } from "@/lib/mappers";
import { formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { AppointmentStatusBadge } from "@/components/shared/status-badge";

export const dynamic = "force-dynamic";

export const metadata = { title: "Payments" };

/**
 * Payment history for the signed-in owner — every appointment that involved
 * money, read straight from the appointments collection.
 */
export default async function PaymentsPage() {
  const user = await requireUser();
  if (!user) redirect("/login");

  const [appointments, pets] = await Promise.all([
    Appointment.find({ ownerId: user.id }).sort({ createdAt: -1 }),
    Pet.find({ ownerId: user.id }),
  ]);

  const petNames = new Map(pets.map((pet) => [String(pet._id), pet.name]));

  const rows = appointments
    .map((appointment) =>
      toAppointmentDTO(appointment, petNames.get(String(appointment.petId)))
    )
    .filter(
      (appointment) =>
        (appointment.amount ?? 0) > 0 &&
        appointment.paymentStatus !== "not_required"
    );

  const paidTotal = rows
    .filter((row) => row.paymentStatus === "paid")
    .reduce((sum, row) => sum + (row.amount ?? 0), 0);
  const dueTotal = rows
    .filter((row) => row.paymentStatus === "pending")
    .reduce((sum, row) => sum + (row.amount ?? 0), 0);

  return (
    <div className="space-y-7">
      <PageHeader
        title="Payments"
        description="Receipts and amounts still due across your appointments."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/25 text-burgundy">
              <Wallet className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-muted-foreground">
                Paid so far
              </p>
              <p className="text-sm font-bold text-foreground">₹{paidTotal}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/25 text-burgundy">
              <CreditCard className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-muted-foreground">
                Still due
              </p>
              <p className="text-sm font-bold text-foreground">₹{dueTotal}</p>
            </div>
          </div>
        </Card>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No payments yet"
          description="Paid and due amounts from your visits will appear here."
          action={
            <Button asChild>
              <Link href="/dashboard/appointments/new">Book an appointment</Link>
            </Button>
          }
        />
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="divide-y divide-border">
              {rows.map((row) => (
                <div
                  key={row.id}
                  className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-foreground">
                      {row.serviceName}
                      <span className="ml-2 font-medium text-muted-foreground">
                        {row.petName ?? "Pet"}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(row.appointmentDate)} · {row.timeSlot} ·{" "}
                      {row.paymentMethod === "razorpay"
                        ? "Online"
                        : "Pay at store"}
                      {row.paymentId ? ` · ${row.paymentId}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-foreground">
                      ₹{row.amount ?? 0}
                    </span>
                    <Badge
                      variant={
                        row.paymentStatus === "paid"
                          ? "success"
                          : row.status === "cancelled"
                            ? "destructive"
                            : "warning"
                      }
                    >
                      {row.paymentStatus === "paid"
                        ? "Paid"
                        : row.status === "cancelled"
                          ? "Cancelled"
                          : "Payment due"}
                    </Badge>
                    <AppointmentStatusBadge
                      status={row.status}
                      autoCancelled={row.autoCancelled}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
