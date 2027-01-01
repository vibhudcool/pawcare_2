import fs from "node:fs";
import path from "node:path";

import { Resend } from "resend";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const FROM = process.env.EMAIL_FROM ?? "Between Us <onboarding@resend.dev>";

export function isMailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

let resendClient: Resend | null = null;
function resend(): Resend {
  if (!resendClient) resendClient = new Resend(process.env.RESEND_API_KEY as string);
  return resendClient;
}

type OutboxEntry = {
  to: string;
  subject: string;
  html: string;
  text: string;
  sentAt: string;
  transport: "resend" | "outbox";
  error?: string;
};

const OUTBOX = path.join(process.cwd(), ".data", "outbox.jsonl");

/** Development inbox: when RESEND_API_KEY is absent every message is persisted
 * here instead of being silently dropped, so verification and reset flows stay
 * fully testable. Never used when a mail provider is configured. */
function writeToOutbox(entry: OutboxEntry) {
  try {
    fs.mkdirSync(path.dirname(OUTBOX), { recursive: true });
    fs.appendFileSync(OUTBOX, `${JSON.stringify(entry)}\n`, "utf8");
  } catch {
    // Read-only filesystems should not break request handling.
  }
}

export function readOutbox(limit = 20): OutboxEntry[] {
  if (isMailConfigured()) return [];
  try {
    if (!fs.existsSync(OUTBOX)) return [];
    return fs
      .readFileSync(OUTBOX, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as OutboxEntry)
      .sort((a, b) => b.sentAt.localeCompare(a.sentAt))
      .slice(0, limit);
  } catch {
    return [];
  }
}

function layout(options: { title: string; body: string; cta?: { label: string; url: string } }) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#FFF8F2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF8F2;padding:32px 12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:24px;overflow:hidden;border:1px solid #F3DCD6;">
          <tr><td style="background:linear-gradient(135deg,#E8A0BF,#B8A4E3);padding:26px 32px;">
            <p style="margin:0;color:#fff;font-size:13px;letter-spacing:3px;text-transform:uppercase;">Between Us</p>
            <h1 style="margin:6px 0 0;color:#fff;font-size:23px;font-weight:600;">${options.title}</h1>
          </td></tr>
          <tr><td style="padding:32px;color:#3B2B33;font-size:15px;line-height:1.65;">
            ${options.body}
            ${
              options.cta
                ? `<p style="margin:28px 0 0;"><a href="${options.cta.url}" style="display:inline-block;background:#A64D79;color:#fff;text-decoration:none;padding:13px 26px;border-radius:999px;font-weight:600;">${options.cta.label}</a></p>
                   <p style="margin:18px 0 0;font-size:12px;color:#8A7580;word-break:break-all;">If the button does not work, paste this link into your browser:<br />${options.cta.url}</p>`
                : ""
            }
          </td></tr>
          <tr><td style="padding:18px 32px 28px;border-top:1px solid #F6E7E2;color:#9A8890;font-size:12px;">
            Two hearts. One story. Endless memories. · <a href="${APP_URL}" style="color:#A64D79;text-decoration:none;">between-us</a>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

async function deliver(options: {
  to: string;
  subject: string;
  title: string;
  body: string;
  cta?: { label: string; url: string };
  text: string;
}) {
  const html = layout({ title: options.title, body: options.body, cta: options.cta });
  if (!isMailConfigured()) {
    writeToOutbox({
      to: options.to,
      subject: options.subject,
      html,
      text: options.text,
      sentAt: new Date().toISOString(),
      transport: "outbox",
    });
    return { delivered: false as const };
  }
  try {
    await resend().emails.send({
      from: FROM,
      to: options.to,
      subject: options.subject,
      html,
      text: options.text,
    });
    return { delivered: true as const };
  } catch (error) {
    writeToOutbox({
      to: options.to,
      subject: options.subject,
      html,
      text: options.text,
      sentAt: new Date().toISOString(),
      transport: "outbox",
      error: error instanceof Error ? error.message : "unknown error",
    });
    return { delivered: false as const };
  }
}

export async function sendVerificationEmail(input: { to: string; name: string; url: string }) {
  return deliver({
    to: input.to,
    subject: "Confirm your Between Us email",
    title: "One small step to your private room",
    body: `<p style="margin:0 0 14px;">Hi ${input.name || "there"},</p>
      <p style="margin:0 0 14px;">Confirm your email address to secure your account and to let your partner find you safely.</p>
      <p style="margin:0;color:#8A7580;font-size:13px;">This link expires in 24 hours.</p>`,
    cta: { label: "Verify my email", url: input.url },
    text: `Verify your Between Us email: ${input.url}`,
  });
}

export async function sendPasswordResetEmail(input: { to: string; name: string; url: string }) {
  return deliver({
    to: input.to,
    subject: "Reset your Between Us password",
    title: "Let's get you back in",
    body: `<p style="margin:0 0 14px;">Hi ${input.name || "there"},</p>
      <p style="margin:0 0 14px;">Someone asked to reset the password for your Between Us account. If that was you, choose a new password below.</p>
      <p style="margin:0;color:#8A7580;font-size:13px;">If this wasn't you, you can safely ignore this email — your password will stay the same.</p>`,
    cta: { label: "Choose a new password", url: input.url },
    text: `Reset your Between Us password: ${input.url}`,
  });
}

export async function sendTwoFactorEmail(input: { to: string; otp: string }) {
  return deliver({
    to: input.to,
    subject: "Your Between Us verification code",
    title: "Your one-time code",
    body: `<p style="margin:0 0 14px;">Use this code to finish signing in:</p>
      <p style="margin:0;font-size:30px;letter-spacing:8px;font-weight:700;color:#A64D79;">${input.otp}</p>
      <p style="margin:14px 0 0;color:#8A7580;font-size:13px;">It expires in 5 minutes. If you didn't try to sign in, change your password.</p>`,
    text: `Your Between Us verification code is ${input.otp}`,
  });
}

export async function sendInvitationEmail(input: {
  to: string;
  inviterName: string;
  message?: string | null;
  url: string;
}) {
  return deliver({
    to: input.to,
    subject: `${input.inviterName} wants to share a private room with you`,
    title: `${input.inviterName} is waiting for you`,
    body: `<p style="margin:0 0 14px;">${input.inviterName} invited you to Between Us — a quiet, private place for the two of you to write, remember and celebrate.</p>
      ${input.message ? `<blockquote style="margin:0 0 14px;padding:12px 16px;background:#FFF8F2;border-left:3px solid #E8A0BF;border-radius:8px;color:#5A4149;">“${input.message}”</blockquote>` : ""}
      <p style="margin:0;color:#8A7580;font-size:13px;">Nothing is shared until you both agree. Only you and ${input.inviterName} will ever see what lives inside.</p>`,
    cta: { label: "Open my invitation", url: input.url },
    text: `${input.inviterName} invited you to Between Us: ${input.url}`,
  });
}

export async function sendConnectionAcceptedEmail(input: { to: string; partnerName: string }) {
  return deliver({
    to: input.to,
    subject: `You and ${input.partnerName} are connected`,
    title: "Your private room is ready",
    body: `<p style="margin:0 0 14px;">${input.partnerName} accepted your invitation. Your shared room now holds your diaries, memories and letters — visible only to the two of you.</p>
      <p style="margin:0;color:#8A7580;font-size:13px;">Start with a first diary entry. It only takes a minute.</p>`,
    cta: { label: "Open our room", url: `${APP_URL}/dashboard` },
    text: `You and ${input.partnerName} are now connected on Between Us: ${APP_URL}/dashboard`,
  });
}

export async function sendLetterUnlockedEmail(input: { to: string; fromName: string; title: string }) {
  return deliver({
    to: input.to,
    subject: `${input.fromName} left you a letter`,
    title: "A letter just unlocked",
    body: `<p style="margin:0 0 14px;">A letter from ${input.fromName} — “${input.title}” — is ready to be opened.</p>
      <p style="margin:0;color:#8A7580;font-size:13px;">The words stay on our server until you open them, then only you can read them.</p>`,
    cta: { label: "Open the letter", url: `${APP_URL}/letters` },
    text: `A letter from ${input.fromName} unlocked: ${APP_URL}/letters`,
  });
}

export async function sendReminderEmail(input: {
  to: string;
  title: string;
  body: string;
  href?: string;
  subject?: string;
}) {
  return deliver({
    to: input.to,
    subject: input.subject ?? input.title,
    title: input.title,
    body: `<p style="margin:0;">${input.body}</p>`,
    cta: input.href ? { label: "Open Between Us", url: `${APP_URL}${input.href}` } : undefined,
    text: `${input.title} — ${input.body}`,
  });
}
