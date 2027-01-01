import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { memoryAdapter } from "better-auth/adapters/memory";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";

import { getLocalDatabase } from "@/lib/db/local-store";
import { getMongoDb, isMongoEnabled } from "@/lib/db/repo";
import { isMailConfigured, sendPasswordResetEmail, sendVerificationEmail } from "@/lib/mail";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

function trustedOrigins(): string[] {
  const origins = new Set<string>([APP_URL, "http://localhost:3000", "http://127.0.0.1:3000"]);
  if (process.env.VERCEL_URL) origins.add(`https://${process.env.VERCEL_URL}`);
  if (process.env.BETTER_AUTH_URL) origins.add(process.env.BETTER_AUTH_URL);
  // Sandbox previews are served from dynamic hosts; the session cookie is still
  // HttpOnly + SameSite=Lax, so origin trust is scoped to the preview platform.
  origins.add("https://*.e2b.app");
  origins.add("https://*.vercel.app");
  return [...origins];
}

function localAdapterDb() {
  const db = getLocalDatabase();
  for (const table of ["user", "session", "account", "verification", "twoFactor"]) {
    if (!db[table]) db[table] = [];
  }
  return db;
}

async function createAuth() {
  const database = isMongoEnabled()
    ? mongodbAdapter(await getMongoDb())
    : memoryAdapter(localAdapterDb(), {});

  return betterAuth({
    appName: "Between Us",
    baseURL: APP_URL,
    secret: process.env.BETTER_AUTH_SECRET ?? "between-us-development-secret-change-me-please",
    database,
    trustedOrigins: trustedOrigins(),
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 60 * 5 },
    },
    advanced: {
      useSecureCookies: APP_URL.startsWith("https://"),
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: APP_URL.startsWith("https://"),
      },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 8 },
        "/sign-up/email": { window: 300, max: 6 },
        "/forget-password": { window: 300, max: 4 },
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      // Verification is enforced where it matters: partner matching and
      // invitations only trust verified addresses. Signing in before verifying
      // keeps the first-run experience smooth; a banner nags until verified.
      requireEmailVerification: false,
      sendResetPassword: async ({ user, url }) => {
        await sendPasswordResetEmail({ to: user.email, name: user.name, url });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60 * 24,
      sendVerificationEmail: async ({ user, url }) => {
        await sendVerificationEmail({ to: user.email, name: user.name, url });
      },
    },
    socialProviders:
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET,
              prompt: "select_account",
            },
          }
        : {},
    account: {
      accountLinking: { enabled: true, trustedProviders: ["google"] },
    },
    user: {
      additionalFields: {
        role: { type: "string", required: false, defaultValue: "user", input: false },
        suspended: { type: "boolean", required: false, defaultValue: false, input: false },
        suspendedReason: { type: "string", required: false, input: false },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            if (!isMailConfigured()) return { data: user };
            return { data: user };
          },
        },
      },
    },
    plugins: [
      twoFactor({
        issuer: "Between Us",
        otpOptions: {
          async sendOTP({ user, otp }) {
            const { sendTwoFactorEmail } = await import("@/lib/mail");
            await sendTwoFactorEmail({ to: user.email, otp });
          },
        },
      }),
      // Must stay last: it forwards Set-Cookie headers from Server Actions.
      nextCookies(),
    ],
  });
}

type AuthInstance = Awaited<ReturnType<typeof createAuth>>;

const globalForAuth = globalThis as typeof globalThis & { __betweenUsAuth?: Promise<AuthInstance> };

export function getAuth(): Promise<AuthInstance> {
  if (!globalForAuth.__betweenUsAuth) {
    globalForAuth.__betweenUsAuth = createAuth();
  }
  return globalForAuth.__betweenUsAuth;
}

export const authConfigSummary = {
  appUrl: APP_URL,
  googleEnabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  mailEnabled: isMailConfigured(),
};
