import { Badge } from "@/components/ui/badge";

type Tone = "warning" | "default" | "success" | "destructive" | "secondary";

const appointmentStatusStyles: Record<string, { variant: Tone; label: string }> = {
  pending: { variant: "warning", label: "Pending" },
  confirmed: { variant: "default", label: "Confirmed" },
  in_progress: { variant: "secondary", label: "In Progress" },
  completed: { variant: "success", label: "Completed" },
  cancelled: { variant: "destructive", label: "Cancelled" },
};

export function AppointmentStatusBadge({
  status,
  autoCancelled,
}: {
  status: string;
  autoCancelled?: boolean;
}) {
  if (status === "cancelled" && autoCancelled) {
    return <Badge variant="warning">Expired</Badge>;
  }
  const style =
    appointmentStatusStyles[status] ?? appointmentStatusStyles.pending;
  return <Badge variant={style.variant}>{style.label}</Badge>;
}

export function GenderBadge({ gender }: { gender: "Male" | "Female" }) {
  return <Badge variant="secondary">{gender}</Badge>;
}
