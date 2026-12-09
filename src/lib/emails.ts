/**
 * Simple branded HTML email templates sent through Resend.
 * Kept as plain template strings so the project stays dependency-light.
 */

const brandHtml = (content: string) => `
  <div style="margin:0 auto;max-width:560px;padding:24px;font-family:'Segoe UI',system-ui,-apple-system,sans-serif;background:#FBF6EC;border-radius:16px;">
    <div style="background:#ffffff;border:1px solid #EDE3D5;border-radius:16px;overflow:hidden;">
      <div style="background:#4B1029;padding:20px 28px;display:flex;align-items:center;gap:10px;">
        <div style="width:34px;height:34px;border-radius:10px;background:#ffffff;display:flex;align-items:center;justify-content:center;font-size:18px;">🐾</div>
        <span style="color:#ffffff;font-size:20px;font-weight:800;letter-spacing:-0.02em;">PawCare</span>
      </div>
      <div style="padding:28px;color:#2B241E;line-height:1.6;font-size:15px;">
        ${content}
      </div>
      <div style="padding:18px 28px;background:#F7EFE6;color:#6B6157;font-size:12px;">
        You are receiving this email because you created a PawCare account.
        If this was not you, you can safely ignore this message.
      </div>
    </div>
  </div>
`;

const buttonHtml = (url: string, label: string) => `
  <a href="${url}" style="display:inline-block;margin:18px 0;padding:13px 28px;background:#4B1029;color:#ffffff;border-radius:999px;font-weight:700;text-decoration:none;font-size:15px;">${label}</a>
`;

export function verificationEmailHtml(name: string, url: string) {
  return brandHtml(`
    <h1 style="margin:0 0 8px;font-size:22px;color:#2B241E;">Verify your email address</h1>
    <p style="margin:0 0 6px;">Hi ${name || "there"},</p>
    <p style="margin:0;">Thanks for joining PawCare! Please confirm your email address so we can keep you updated about your pet's appointments and vaccination reminders.</p>
    ${buttonHtml(url, "Verify my email")}
    <p style="margin:0;color:#6B6157;font-size:13px;">This link expires in 24 hours. If the button doesn't work, copy and paste this URL into your browser:</p>
    <p style="margin:4px 0 0;word-break:break-all;font-size:13px;color:#4B1029;">${url}</p>
  `);
}

export function resetPasswordEmailHtml(name: string, url: string) {
  return brandHtml(`
    <h1 style="margin:0 0 8px;font-size:22px;color:#2B241E;">Reset your password</h1>
    <p style="margin:0 0 6px;">Hi ${name || "there"},</p>
    <p style="margin:0;">We received a request to reset your PawCare password. Click the button below to choose a new password.</p>
    ${buttonHtml(url, "Reset my password")}
    <p style="margin:0;color:#6B6157;font-size:13px;">This link expires in 1 hour. If you didn't request a reset, you can ignore this email — your password will stay the same.</p>
  `);
}

/**
 * Appointment status change — sent when a vet, groomer or admin confirms,
 * starts, completes or cancels a booking.
 */
export function appointmentStatusEmailHtml(
  name: string,
  title: string,
  message: string,
  appointmentUrl: string
) {
  return brandHtml(`
    <h1 style="margin:0 0 8px;font-size:22px;color:#2B241E;">${title}</h1>
    <p style="margin:0 0 6px;">Hi ${name || "there"},</p>
    <p style="margin:0;">${message}</p>
    ${buttonHtml(appointmentUrl, "View my appointments")}
    <p style="margin:14px 0 0;color:#6B6157;font-size:13px;">
      You can reschedule or cancel from the appointments page — the old slot is
      released automatically when you move a booking.
    </p>
  `);
}

/** Payment receipt for an online or in-store payment. */
export function paymentEmailHtml(
  name: string,
  serviceName: string,
  amount: number,
  method: string,
  appointmentDate: string,
  appointmentUrl: string
) {
  return brandHtml(`
    <h1 style="margin:0 0 8px;font-size:22px;color:#2B241E;">Payment received</h1>
    <p style="margin:0 0 6px;">Hi ${name || "there"},</p>
    <p style="margin:0 0 14px;">
      We have recorded your payment of <strong>₹${amount}</strong> for
      <strong>${serviceName}</strong> (${method}) scheduled for
      ${appointmentDate}.
    </p>
    <p style="margin:0;padding:14px 16px;background:#F7EFE6;border-radius:12px;font-size:14px;">
      Keep this email for your records. Show the payment status in the
      appointments page if the front desk asks.
    </p>
    ${buttonHtml(appointmentUrl, "Open appointments")}
  `);
}

/** Gentle nudge for an overdue / due-soon reminder. */
export function reminderEmailHtml(
  name: string,
  petName: string,
  title: string,
  dueDate: string,
  remindersUrl: string
) {
  return brandHtml(`
    <h1 style="margin:0 0 8px;font-size:22px;color:#2B241E;">Reminder: ${title}</h1>
    <p style="margin:0 0 6px;">Hi ${name || "there"},</p>
    <p style="margin:0 0 14px;">
      Your ${title.toLowerCase()} for <strong>${petName}</strong> is due on
      <strong>${dueDate}</strong>.
    </p>
    ${buttonHtml(remindersUrl, "Open my reminders")}
  `);
}
