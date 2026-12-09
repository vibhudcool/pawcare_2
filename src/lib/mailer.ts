import mongoose from "mongoose";
import { Resend } from "resend";
import { getDatabase } from "./db";

/**
 * One shared transactional-email sender for the whole app.
 *
 * Resend is optional: without `RESEND_API_KEY` the app still runs, the message
 * is simply logged to the server console (handy in local development). This
 * mirrors how the auth emails already behave, so verification mails and
 * appointment updates never disagree.
 */
const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const emailFrom = process.env.EMAIL_FROM ?? "PawCare <onboarding@resend.dev>";

export async function sendEmail(
  to: string,
  subject: string,
  html: string,
  url?: string
): Promise<void> {
  if (!to) return;
  if (!resend) {
    console.warn(
      `[PawCare] RESEND_API_KEY not set — skipping email "${subject}" to ${to}` +
        (url ? `. Dev link: ${url}` : "")
    );
    return;
  }
  try {
    await resend.emails.send({ from: emailFrom, to, subject, html });
  } catch (error) {
    // An email failure must never break the user-facing action.
    console.error(`[PawCare] Failed to send email to ${to}:`, error);
  }
}

/**
 * Look up the address belonging to a Better Auth user id and send mail.
 * Silently does nothing when the user cannot be found.
 */
export async function sendEmailToUserId(
  userId: string,
  subject: string,
  html: string
): Promise<void> {
  if (!userId) return;
  try {
    const db = await getDatabase();
    let filter: Record<string, unknown> = { _id: userId };
    if (mongoose.Types.ObjectId.isValid(userId)) {
      filter = { _id: new mongoose.Types.ObjectId(userId) };
    }
    const user = await db
      .collection("user")
      .findOne(filter, { projection: { email: 1 } });
    if (user?.email) await sendEmail(user.email, subject, html);
  } catch {
    // Never let a missing profile break the flow.
  }
}

/** Email + display name for a user id (used to address emails). */
export async function userEmailName(
  userId: string
): Promise<{ email: string; name: string } | null> {
  if (!userId) return null;
  try {
    const db = await getDatabase();
    let filter: Record<string, unknown> = { _id: userId };
    if (mongoose.Types.ObjectId.isValid(userId)) {
      filter = { _id: new mongoose.Types.ObjectId(userId) };
    }
    const user = await db
      .collection("user")
      .findOne(filter, { projection: { email: 1, name: 1 } });
    if (!user?.email) return null;
    return { email: user.email, name: user.name ?? "" };
  } catch {
    return null;
  }
}
