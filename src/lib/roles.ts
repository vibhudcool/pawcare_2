import { getSession } from "./session";
import { Doctor, type DoctorDoc } from "@/models/doctor.model";

export type Role = "admin" | "vet" | "user";

function normalize(email: string | null | undefined): string {
  return (email ?? "").trim().toLowerCase();
}

/** Comma separated list of vet emails, e.g. "dr.a@x.com, dr.b@x.com". */
export function vetEmailsFromEnv(): string[] {
  return (process.env.VET_EMAILS ?? "")
    .split(",")
    .map((email) => normalize(email))
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  const adminEmail = normalize(process.env.ADMIN_EMAIL);
  const candidate = normalize(email);
  return Boolean(adminEmail && candidate && candidate === adminEmail);
}

export function isVetEmail(email: string | null | undefined): boolean {
  const candidate = normalize(email);
  if (!candidate) return false;
  return vetEmailsFromEnv().includes(candidate);
}

/**
 * The role of the currently signed-in user. A vet is either listed in
 * `VET_EMAILS` or owns one of the seeded Doctor profiles.
 */
export async function getRole(): Promise<Role> {
  const session = await getSession();
  const email = session?.user.email;
  if (isAdminEmail(email)) return "admin";
  if (isVetEmail(email)) return "vet";
  try {
    const doctor = await Doctor.findOne({ email: normalize(email) }).lean();
    if (doctor) return "vet";
  } catch {
    // Database not reachable — fall back to the env based check only.
  }
  return "user";
}

export async function isAdminSession(): Promise<boolean> {
  return (await getRole()) === "admin";
}

/** Returns the admin user, or null when the visitor is not the admin. */
export async function requireAdminUser() {
  const session = await getSession();
  if (!session?.user || !isAdminEmail(session.user.email)) return null;
  return session.user;
}

/** The Doctor profile belonging to an email, if any. */
export async function findDoctorByEmail(
  email: string | null | undefined
): Promise<DoctorDoc | null> {
  const candidate = normalize(email);
  if (!candidate) return null;
  try {
    return await Doctor.findOne({ email: candidate });
  } catch {
    return null;
  }
}

/**
 * Returns the signed-in vet together with their Doctor profile
 * (profile may be null if it has not been set up yet).
 */
export async function requireVetUser() {
  const session = await getSession();
  if (!session?.user) return null;
  if (!isVetEmail(session.user.email)) return null;

  const doctor = await findDoctorByEmail(session.user.email);
  return { user: session.user, doctor };
}
