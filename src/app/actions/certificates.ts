"use server";

import { revalidatePath } from "next/cache";
import { Certificate } from "@/models/certificate.model";
import { requireVetUser } from "@/lib/roles";
import { certificateSchema } from "@/lib/validations/certificate";
import { toCertificateDTO } from "@/lib/mappers";
import type { ActionResult, CertificateDTO } from "@/types";

type OwnDoctor =
  | { ok: true; userId: string; doctorId: string }
  | { ok: false; error: string };

/** The Doctor profile owned by the signed-in vet. */
async function requireOwnDoctor(): Promise<OwnDoctor> {
  const vet = await requireVetUser();
  if (!vet) return { ok: false, error: "You must be signed in as a veterinarian." };
  if (!vet.doctor) {
    return {
      ok: false,
      error:
        "No doctor profile is linked to this account. Ask the admin to add your email to the doctor list.",
    };
  }
  return {
    ok: true,
    userId: vet.user.id,
    doctorId: String(vet.doctor._id),
  };
}

function parseCertificate(input: unknown): ActionResult<CertificateDTO> | null {
  const parsed = certificateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid certificate details.",
    };
  }
  return null;
}

export async function createCertificate(
  input: unknown
): Promise<ActionResult<CertificateDTO>> {
  const own = await requireOwnDoctor();
  if (!own.ok) return { success: false, error: own.error };

  const invalid = parseCertificate(input);
  if (invalid) return invalid;

  const parsed = certificateSchema.parse(input);

  try {
    const certificate = await Certificate.create({
      title: parsed.title,
      issuingOrganization: parsed.issuingOrganization,
      year: parsed.year,
      image: parsed.image ?? "",
      doctorId: own.doctorId,
      ownerUserId: own.userId,
    });
    revalidatePath("/vet/certificates");
    revalidatePath("/dashboard/appointments/new");
    return { success: true, data: toCertificateDTO(certificate) };
  } catch {
    return { success: false, error: "Could not save the certificate." };
  }
}

export async function updateCertificate(
  id: string,
  input: unknown
): Promise<ActionResult<CertificateDTO>> {
  const own = await requireOwnDoctor();
  if (!own.ok) return { success: false, error: own.error };

  const invalid = parseCertificate(input);
  if (invalid) return invalid;

  const parsed = certificateSchema.parse(input);

  try {
    const certificate = await Certificate.findOne({
      _id: id,
      ownerUserId: own.userId,
      doctorId: own.doctorId,
    });
    if (!certificate) return { success: false, error: "Certificate not found." };

    certificate.title = parsed.title;
    certificate.issuingOrganization = parsed.issuingOrganization;
    certificate.year = parsed.year;
    certificate.image = parsed.image ?? "";
    await certificate.save();

    revalidatePath("/vet/certificates");
    revalidatePath("/dashboard/appointments/new");
    return { success: true, data: toCertificateDTO(certificate) };
  } catch {
    return { success: false, error: "Could not update the certificate." };
  }
}

export async function deleteCertificate(id: string): Promise<ActionResult> {
  const own = await requireOwnDoctor();
  if (!own.ok) return { success: false, error: own.error };

  try {
    const deleted = await Certificate.findOneAndDelete({
      _id: id,
      ownerUserId: own.userId,
      doctorId: own.doctorId,
    });
    if (!deleted) return { success: false, error: "Certificate not found." };

    revalidatePath("/vet/certificates");
    revalidatePath("/dashboard/appointments/new");
    return { success: true };
  } catch {
    return { success: false, error: "Could not delete the certificate." };
  }
}
