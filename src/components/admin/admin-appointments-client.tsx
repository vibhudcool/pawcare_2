"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Inbox, Scissors, XCircle } from "lucide-react";
import { toast } from "sonner";
import { setAppointmentStatus } from "@/app/actions/admin";
import { assignGroomer } from "@/app/actions/groomer";
import type { AppointmentDTO, GroomerDTO } from "@/types";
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

type Row = AppointmentDTO & { ownerEmail: string };

export function AdminAppointmentsClient({
  rows,
  groomers,
}: {
  rows: Row[];
  groomers: GroomerDTO[];
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  function assign(appointmentId: string, groomerId: string) {
    startTransition(async () => {
      const result = await assignGroomer(appointmentId, groomerId);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Groomer assigned.");
      router.refresh();
    });
  }

  function update(
    id: string,
    status: "confirmed" | "in_progress" | "completed" | "cancelled"
  ) {
    startTransition(async () => {
      const result = await setAppointmentStatus(id, status);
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
        title="Appointments"
        description="Confirm, start, complete or cancel bookings — and assign a groomer."
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No bookings yet"
          description="When a pet parent books, it shows up here for you to confirm."
        />
      ) : (
        <Card>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pet</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Veterinarian / Groomer</TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-semibold text-foreground">
                      {row.petName ?? "Pet"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {row.ownerEmail}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-foreground">
                        {row.serviceName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {row.appointmentType === "veterinary"
                          ? "Veterinary"
                          : "Grooming"}
                      </p>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {row.doctorName || row.groomerName || "—"}
                      {row.appointmentType === "grooming" && groomers.length > 0 && (
                        <select
                          className="mt-1 block w-full rounded-sm border border-border bg-card px-2 py-1 text-xs"
                          value={row.groomerId ?? ""}
                          onChange={(event) =>
                            event.target.value &&
                            assign(row.id, event.target.value)
                          }
                        >
                          <option value="">Assign groomer…</option>
                          {groomers.map((groomer) => (
                            <option key={groomer.id} value={groomer.id}>
                              {groomer.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(row.appointmentDate)}
                      <span className="block text-xs">{row.timeSlot}</span>
                    </TableCell>
                    <TableCell>
                      <AppointmentStatusBadge
                        status={row.status}
                        autoCancelled={row.autoCancelled}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        {row.status === "pending" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={pending}
                            onClick={() => update(row.id, "confirmed")}
                          >
                            <Check />
                            Confirm
                          </Button>
                        )}
                        {row.status === "confirmed" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={pending}
                            onClick={() => update(row.id, "in_progress")}
                          >
                            <Scissors />
                            Start
                          </Button>
                        )}
                        {(row.status === "confirmed" ||
                          row.status === "in_progress") && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={pending}
                            onClick={() => update(row.id, "completed")}
                          >
                            <Check />
                            Complete
                          </Button>
                        )}
                        {(row.status === "pending" ||
                          row.status === "confirmed" ||
                          row.status === "in_progress") && (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={pending}
                            onClick={() => update(row.id, "cancelled")}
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
