import { Doctor, SLOT_MODES, type DoctorDoc } from "@/models/doctor.model";
import { ensureDoctorsSeeded } from "@/lib/doctors";
import { todayString } from "@/lib/serialize";

/** Times offered by each doctor. */
export const SLOT_TIMES = ["10:00 AM", "12:00 PM", "03:00 PM", "05:00 PM"];
export const SLOT_DAYS_AHEAD = 7;

export interface SlotDTO {
  id: string;
  date: string;
  time: string;
  mode: "video" | "in_clinic";
  isBooked: boolean;
}

function dateString(daysAhead: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Fill a doctor's calendar with demo slots if it is still empty. */
export async function ensureDoctorSlots(doctorId: string): Promise<void> {
  const doctor = await Doctor.findById(doctorId);
  if (!doctor || doctor.slots.length > 0) return;

  const slots: {
    date: string;
    time: string;
    mode: "video" | "in_clinic";
    isBooked: boolean;
  }[] = [];
  for (let day = 1; day <= SLOT_DAYS_AHEAD; day += 1) {
    const date = dateString(day);
    for (const time of SLOT_TIMES) {
      for (const mode of SLOT_MODES) {
        slots.push({ date, time, mode, isBooked: false });
      }
    }
  }

  doctor.slots = slots as DoctorDoc["slots"];
  await doctor.save();
}

/** Make sure the three demo doctors exist and have free slots. */
export async function ensureAllDoctorSlots(): Promise<void> {
  await ensureDoctorsSeeded();
  const doctors = await Doctor.find();
  for (const doctor of doctors) {
    await ensureDoctorSlots(String(doctor._id));
  }
}

export function toSlotDTO(slot: DoctorDoc["slots"][number]): SlotDTO {
  return {
    id: String(slot._id),
    date: slot.date,
    time: slot.time,
    mode: slot.mode,
    isBooked: slot.isBooked,
  };
}

function groupFreeSlots(
  doctor: DoctorDoc,
  today: string
): { date: string; slots: SlotDTO[] }[] {
  const free = doctor.slots
    .filter((slot) => !slot.isBooked && slot.date >= today)
    .sort((a, b) =>
      `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)
    );

  const grouped = new Map<string, SlotDTO[]>();
  for (const slot of free) {
    const list = grouped.get(slot.date) ?? [];
    list.push(toSlotDTO(slot));
    grouped.set(slot.date, list);
  }
  return [...grouped.entries()].map(([date, slots]) => ({ date, slots }));
}

/** Free slots for one doctor, soonest first. */
export async function listFreeSlots(
  doctorId: string
): Promise<{ date: string; slots: SlotDTO[] }[]> {
  await ensureDoctorSlots(doctorId);
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) return [];
  return groupFreeSlots(doctor, todayString());
}

/**
 * Free slots for many doctors in a single query — used by the booking page
 * so it does not run one round trip per doctor.
 */
export async function listFreeSlotsForDoctors(
  doctorIds: string[]
): Promise<Record<string, { date: string; slots: SlotDTO[] }[]>> {
  if (doctorIds.length === 0) return {};
  await ensureDoctorsSeeded();

  const doctors = await Doctor.find({ _id: { $in: doctorIds } });
  const today = todayString();
  const result: Record<string, { date: string; slots: SlotDTO[] }[]> = {};

  for (const doctor of doctors) {
    if (doctor.slots.length === 0) await ensureDoctorSlots(String(doctor._id));
    result[String(doctor._id)] = groupFreeSlots(doctor, today);
  }

  for (const id of doctorIds) {
    if (!result[id]) result[id] = [];
  }
  return result;
}

/** Add a slot to a doctor's calendar. */
export async function addSlot(
  doctorId: string,
  input: { date: string; time: string; mode: "video" | "in_clinic" }
): Promise<SlotDTO> {
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) throw new Error("Doctor not found");

  const exists = doctor.slots.some(
    (slot) => slot.date === input.date && slot.time === input.time && slot.mode === input.mode
  );
  if (exists) throw new Error("That slot already exists.");

  doctor.slots.push({ ...input, isBooked: false } as DoctorDoc["slots"][number]);
  await doctor.save();

  const created = doctor.slots[doctor.slots.length - 1];
  return toSlotDTO(created);
}

/** Remove a slot. Booked slots cannot be removed. */
export async function removeSlot(doctorId: string, slotId: string): Promise<void> {
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) throw new Error("Doctor not found");

  const slot = doctor.slots.find((item) => String(item._id) === slotId);
  if (!slot) throw new Error("Slot not found");
  if (slot.isBooked) throw new Error("Booked slots cannot be removed.");

  doctor.slots = doctor.slots.filter(
    (item) => String(item._id) !== slotId
  ) as DoctorDoc["slots"];
  await doctor.save();
}

/** Mark a slot as booked (called when an appointment is created). */
export async function bookSlot(doctorId: string, slotId: string): Promise<void> {
  await Doctor.updateOne(
    { _id: doctorId, "slots._id": slotId },
    { $set: { "slots.$.isBooked": true } }
  );
}
