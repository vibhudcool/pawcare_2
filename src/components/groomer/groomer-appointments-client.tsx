"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Check,
  Loader2,
  Play,
  Scissors,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { setGroomerAppointmentStatus } from "@/app/actions/groomer";
import type { AppointmentDTO } from "@/types";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { AppointmentStatusBadge } from "@/components/shared/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function GroomerAppointmentsClient({
  appointments,
  ownerNames,
}: {
  appointments: AppointmentDTO[];
  ownerNames: Record<string, string>;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  function update(id: string, status: "confirmed" | "in_progress" | "completed" | "cancelled") {
    startTransition(async () => {
      const result = await setGroomerAppointmentStatus(id, status);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Appointment updated.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="My appointments"
        description="Grooming visits assigned to you — start, complete or cancel each one."
      />

      {appointments.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Nothing assigned yet"
          description="When the admin assigns a grooming visit, it shows up here."
        />
      ) : (
        <Card>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pet</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments.map((appointment) => (
                  <TableRow key={appointment.id}>
                    <TableCell className="font-semibold text-foreground">
                      <span className="flex items-center gap-2">
                        <Scissors className="h-4 w-4 text-burgundy" />
                        {appointment.petName ?? "Pet"}
                      </span>
                    </TableCell>
                    <TableCell>{appointment.serviceName}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {ownerNames[appointment.ownerId] ?? "Owner"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(appointment.appointmentDate)} ·{" "}
                      {appointment.timeSlot}
                    </TableCell>
                    <TableCell>
                      <AppointmentStatusBadge
                        status={appointment.status}
                        autoCancelled={appointment.autoCancelled}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {appointment.status === "pending" && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={pending}
                            onClick={() => update(appointment.id, "confirmed")}
                          >
                            <Check />
                            Confirm
                          </Button>
                        )}
                        {(appointment.status === "confirmed" ||
                          appointment.status === "pending") && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={pending}
                            onClick={() => update(appointment.id, "in_progress")}
                          >
                            <Play />
                            Start
                          </Button>
                        )}
                        {appointment.status !== "completed" &&
                          appointment.status !== "cancelled" && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={pending}
                              onClick={() => update(appointment.id, "completed")}
                            >
                              <Check />
                              Complete
                            </Button>
                          )}
                        {appointment.status !== "completed" &&
                          appointment.status !== "cancelled" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={pending}
                              onClick={() => update(appointment.id, "cancelled")}
                            >
                              <XCircle />
                              Cancel
                            </Button>
                          )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
