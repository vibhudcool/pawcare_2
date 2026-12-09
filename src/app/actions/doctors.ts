"use server";

import { revalidatePath } from "next/cache";
import { Doctor } from "@/models/doctor.model";
import { requireVetUser, isVetEmail } from "@/lib/roles";
import { clinicDetailsSchema, doctorProfileSchema } from "@/lib/validations/doctor";
import { nextDoctorCode } from "@/lib/doctors";
import { toDoctorDTO } from "@/lib/mappers";
import type { ActionResult, DoctorDTO } from "@/types";

/**
 * A veterinarian account creates its own doctor profile. The profile email is
 * taken from the signed-in account, so it can never be spoofed.
 */
export async function createDoctorProfile(
  input: unknown
): Promise<ActionResult<DoctorDTO>> {
  const vet = await requireVetUser();
  if (!vet) return { success: false, error: "You must be signed in." };
  if (vet.doctor) {
    return { success: false, error: "This account already has a doctor profile." };
  }

  const parsed = doctorProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid doctor details.",
    };
  }

  try {
    const doctor = await Doctor.create({
      doctorId: await nextDoctorCode(),
      name: parsed.data.name,
      qualification: parsed.data.qualification,
      specialty: parsed.data.specialty,
      experienceYears: parsed.data.experienceYears,
      bio: parsed.data.bio ?? "",
      image: parsed.data.image ?? "",
      clinicAddress: parsed.data.clinicAddress ?? "",
      state: parsed.data.state ?? "",
      city: parsed.data.city ?? "",
      email: vet.user.email.toLowerCase(),
      slots: [],
    });

    revalidatePath("/vet");
    revalidatePath("/vet/slots");
    revalidatePath("/dashboard/appointments/new");
    return { success: true, data: toDoctorDTO(doctor) };
  } catch {
    return { success: false, error: "Could not create the doctor profile." };
  }
}

/** Update the signed-in vet's clinic address / state / city. */
export async function updateClinicDetails(
  input: unknown
): Promise<ActionResult> {
  const vet = await requireVetUser();
  if (!vet) return { success: false, error: "You must be signed in." };
  if (!vet.doctor) {
    return { success: false, error: "Create your doctor profile first." };
  }

  const parsed = clinicDetailsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid clinic details.",
    };
  }

  await Doctor.updateOne(
    { _id: vet.doctor._id },
    {
      $set: {
        clinicAddress: parsed.data.clinicAddress ?? "",
        state: parsed.data.state ?? "",
        city: parsed.data.city ?? "",
      },
    }
  );

  revalidatePath("/vet");
  revalidatePath("/dashboard/appointments/new");
  return { success: true };
}

/** Helper used by the UI to decide whether the profile form should show. */
export async function canCreateDoctorProfile(): Promise<boolean> {
  const session = await requireVetUser();
  if (!session) return false;
  return !session.doctor && isVetEmail(session.user.email);
}
