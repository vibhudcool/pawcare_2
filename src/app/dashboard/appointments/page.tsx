import { redirect } from "next/navigation";
import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { Feedback } from "@/models/feedback.model";
import { requireUser } from "@/lib/session";
import { expireUnconfirmedAppointments } from "@/lib/expiry";
import { todayString } from "@/lib/serialize";
import { toAppointmentDTO } from "@/lib/mappers";
import { AppointmentsClient } from "@/components/dashboard/appointments-client";

export const dynamic = "force-dynamic";

export const metadata = { title: "Appointments" };

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ feedback?: string }>;
}) {
  const user = await requireUser();
  if (!user) redirect("/login");
  const { feedback } = await searchParams;

  // Slots that passed without confirmation are cancelled automatically.
  await expireUnconfirmedAppointments();

  const [appointments, pets, feedbacks] = await Promise.all([
    Appointment.find({ ownerId: user.id }).sort({ appointmentDate: -1 }),
    Pet.find({ ownerId: user.id }),
    Feedback.find({ ownerId: user.id }).select("appointmentId"),
  ]);

  const petNames = new Map(pets.map((p) => [String(p._id), p.name]));
  const today = todayString();

  const all = appointments.map((a) =>
    toAppointmentDTO(a, petNames.get(String(a.petId)))
  );

  const upcoming = all
    .filter(
      (a) =>
        (a.status === "pending" ||
          a.status === "confirmed" ||
          a.status === "in_progress") &&
        a.appointmentDate >= today
    )
    .sort((a, b) =>
      `${a.appointmentDate}T${a.timeSlot}`.localeCompare(
        `${b.appointmentDate}T${b.timeSlot}`
      )
    );

  const others = all.filter((a) => !upcoming.includes(a));
  const expired = all.filter(
    (a) => a.status === "cancelled" && a.autoCancelled
  );

  const reviewedIds = new Set(
    feedbacks.map((feedback) => String(feedback.appointmentId))
  );

  // Deep link from a "please rate your doctor" notification.
  const feedbackAppointment =
    all.find(
      (appointment) =>
        appointment.id === feedback && appointment.status === "completed"
    ) ?? null;

  return (
    <AppointmentsClient
      upcoming={upcoming}
      others={others}
      expired={expired}
      reviewedIds={reviewedIds}
      feedbackAppointment={feedbackAppointment}
    />
  );
}
