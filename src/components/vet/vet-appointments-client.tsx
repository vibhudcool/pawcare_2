"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, Video, XCircle } from "lucide-react";
import { toast } from "sonner";
import { setVetAppointmentStatus } from "@/app/actions/vet";
import type { AppointmentDTO } from "@/types";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

export function VetAppointmentsClient({
  appointments,
  ownerNames,
}: {
  appointments: AppointmentDTO[];
  ownerNames: Record<string, string>;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  function update(id: string, status: "confirmed" | "completed" | "cancelled") {
    startTransition(async () => {
      const result = await setVetAppointmentStatus(id, status);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(`Appointment ${status}.`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="My appointments"
        description="Confirm, complete or cancel the consultations booked with you."
      />

      {appointments.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No appointments yet"
          description="When a pet parent chooses you for a consultation, it shows up here."
        />
      ) : (
        <Card>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pet</TableHead>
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
                        <CalendarDays className="h-4 w-4 text-primary" />
                        {appointment.petName ?? "Pet"}
                      </span>
                      {appointment.mode === "video" && (
                        <Badge className="mt-1 border-transparent bg-accent/10 text-accent">
                          <Video className="h-3 w-3" />
                          Video
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {ownerNames[appointment.ownerId] ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(appointment.appointmentDate)}
                      <span className="block text-xs">{appointment.timeSlot}</span>
                    </TableCell>
                    <TableCell>
                      <AppointmentStatusBadge status={appointment.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        {appointment.status === "pending" && (
                          <Button
                            size="sm"
                            disabled={pending}
                            onClick={() => update(appointment.id, "confirmed")}
                          >
                            <Check />
                            Confirm
                          </Button>
                        )}
                        {appointment.status === "confirmed" && (
                          <>
                            <Button
                              size="sm"
                              disabled={pending}
                              onClick={() => update(appointment.id, "completed")}
                            >
                              <Check />
                              Complete
                            </Button>
                            {appointment.mode === "video" && (
                              <Button asChild size="sm" variant="outline">
                                <Link href={`/consultation/${appointment.id}`}>
                                  <Video />
                                  Join call
                                </Link>
                              </Button>
                            )}
                          </>
                        )}
                        {(appointment.status === "pending" ||
                          appointment.status === "confirmed") && (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={pending}
                            onClick={() => update(appointment.id, "cancelled")}
                            className="text-muted-foreground hover:text-destructive"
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
