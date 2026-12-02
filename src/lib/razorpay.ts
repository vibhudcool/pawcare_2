import Razorpay from "razorpay";

export function razorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret };
}

/** True when real Razorpay keys are configured. */
export function isRazorpayConfigured(): boolean {
  return razorpayCredentials() !== null;
}

/** Lazily created Razorpay client (only when keys exist). */
export function getRazorpay(): Razorpay | null {
  const credentials = razorpayCredentials();
  if (!credentials) return null;
  return new Razorpay({
    key_id: credentials.keyId,
    key_secret: credentials.keySecret,
  });
}

/** Razorpay needs the amount in paise. */
export function toPaise(amount: number): number {
  return Math.round(amount * 100);
}
