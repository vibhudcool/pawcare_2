import { Appointment } from "@/models/appointment.model";
import { Pet } from "@/models/pet.model";
import { notify } from "@/lib/notifications";
import { formatDate } from "@/lib/format";

/** A slot is considered "expired" this many minutes after it started. */
export const EXPIRY_GRACE_MINUTES = 30;

/** "09:00 AM" + "2026-11-17" -> local Date. */
export function slotToDateTime(
  dateStr: string,
  timeSlot: string
): Date | null {
  const match = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(timeSlot ?? "");
  if (!match) return null;

  let hours = parseInt(match[1], 10) % 12;
  if (/pm/i.test(match[3])) hours += 12;

  const [year, month, day] = (dateStr ?? "").split("-").map(Number);
  if (!year || !month || !day) return null;

  return new Date(year, month - 1, day, hours, parseInt(match[2], 10));
}

export function isSlotExpired(
  dateStr: string,
  timeSlot: string,
  now = new Date()
): boolean {
  const slot = slotToDateTime(dateStr, timeSlot);
  if (!slot) return false;
  return (
    slot.getTime() + EXPIRY_GRACE_MINUTES * 60 * 1000 < now.getTime()
  );
}

/**
 * Cancels pending appointments whose slot has already passed.
 *
 * Called lazily from the appointment pages, at most once per minute, so it
 * costs nothing on ordinary navigation. Returns how many were cancelled.
 */
let lastRun = 0;

export async function expireUnconfirmedAppointments(
  force = false
): Promise<number> {
  const now = Date.now();
  // One indexed query per page load is cheap; the 5s window only stops
  // duplicate work when a layout and its page both ask.
  if (!force && now - lastRun < 5_000) return 0;
  lastRun = now;

  try {
    const stale = await Appointment.find({
      status: "pending",
      autoCancelled: { $ne: true },
    });

    const expired = stale.filter((appointment) =>
      isSlotExpired(appointment.appointmentDate, appointment.timeSlot, new Date(now))
    );

    for (const appointment of expired) {
      // updateOne (not save) so a bad document can never block the batch.
      await Appointment.updateOne(
        { _id: appointment._id },
        {
          $set: {
            status: "cancelled",
            autoCancelled: true,
            expiredAt: new Date(now),
          },
        }
      );

      const pet = await Pet.findById(appointment.petId);
      await notify(appointment.ownerId, {
        type: "status",
        title: "Appointment expired",
        message: `Your ${appointment.serviceName} for ${
          pet?.name ?? "your pet"
        } on ${formatDate(appointment.appointmentDate)} at ${
          appointment.timeSlot
        } wasn't confirmed in time, so it was cancelled. Please book again.`,
        appointmentId: String(appointment._id),
        doctorId: appointment.doctorId,
        doctorName: appointment.doctorName,
      });
    }

    return expired.length;
  } catch (error) {
    console.error("[PawCare] expiry failed:", error);
    return 0;
  }
}
