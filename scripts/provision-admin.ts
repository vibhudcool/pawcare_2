/* eslint-disable no-console */
/**
 * Between Us — admin provisioning.
 *
 * The first administrator is created here, never through public registration.
 *
 *   ADMIN_EMAIL=ops@example.com ADMIN_PASSWORD='a-long-passphrase' npm run admin:provision
 *
 * Optional: ADMIN_NAME="Ops Team" — defaults to the local part of the email.
 *
 * The script is idempotent: running it for an existing account promotes that
 * account and verifies its email, so it can also be used to restore access.
 * It never writes the password anywhere except the auth account record.
 */
import { getAuth } from "@/lib/auth";
import { COLLECTIONS, repo } from "@/lib/db";
import { ensureProfile, completeOnboarding } from "@/services/profiles.service";
import { writeAudit } from "@/services/admin.service";
import type { AuthUser } from "@/types";

type StoredUser = AuthUser & { _id?: string };

async function findUserByEmail(email: string): Promise<StoredUser | null> {
  return repo<StoredUser>(COLLECTIONS.user).findOne({ email: email.toLowerCase() });
}

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? process.argv[2] ?? "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? process.argv[3] ?? "";
  const name = (process.env.ADMIN_NAME ?? "").trim() || email.split("@")[0]?.replace(/[._-]/g, " ") || "Administrator";

  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    console.error("Set ADMIN_EMAIL to a valid address (or pass it as the first argument).");
    process.exit(1);
  }
  if (password.length < 12) {
    console.error("Set ADMIN_PASSWORD to at least 12 characters (or pass it as the second argument).");
    process.exit(1);
  }

  const users = repo<StoredUser>(COLLECTIONS.user);
  let existing = await findUserByEmail(email);

  if (!existing) {
    const auth = await getAuth();
    const created = await auth.api.signUpEmail({ body: { name, email, password } });
    existing = (await findUserByEmail(email)) ?? ({ id: created.user.id } as StoredUser);
    console.log(`· created account ${email}`);
  } else {
    console.log(`· account ${email} already exists — promoting it`);
  }

  const userId = existing.id;

  await users.updateOne(
    { $or: [{ id: userId }, { _id: userId }] },
    {
      $set: {
        role: "admin",
        emailVerified: true,
        suspended: false,
        suspendedReason: null,
        updatedAt: new Date(),
      },
    },
  );

  await ensureProfile({
    id: userId,
    name: existing.name ?? name,
    email,
    image: existing.image ?? null,
  });
  await completeOnboarding(userId, {
    fullName: existing.name ?? name,
    onboardingComplete: true,
    onboardingStep: 4,
  });

  await writeAudit(userId, "admin.provision", "user", userId, { email });

  console.log("\nDone. This account is now an administrator:");
  console.log(`  email:    ${email}`);
  console.log("  password: (the one you supplied)");
  console.log("\nNext steps:");
  console.log("  1. Sign in and enable two-factor authentication in Settings — it is required for admins.");
  console.log("  2. Do not share this account. Create one admin per operator.");
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
