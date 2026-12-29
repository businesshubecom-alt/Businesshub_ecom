import { ensureSeeded } from "@/lib/seed";
import { fail, ok, verifySameOrigin } from "@/lib/api-helpers";
import {
  isUserAccountActive,
  issueSessionCookies,
  sanitizeUser,
  verifyPassword,
} from "@/lib/server-auth";
import { UserModel } from "@/models";

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

export async function POST(req: Request) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  await ensureSeeded();
  const body = (await req.json()) as { email?: string; password?: string };
  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";
  if (!email || !password) return fail("Email and password are required", 400);

  const doc = await UserModel.findOne({ email });
  if (!doc) return fail("Invalid email or password", 401);

  if (doc.lockUntil && doc.lockUntil > new Date()) {
    return fail("Too many failed login attempts. Please try again in 15 minutes.", 429);
  }

  const record = doc.toObject() as unknown as Record<string, unknown>;
  if (!isUserAccountActive(record)) {
    return fail("Your account is inactive or blocked. Please contact support.", 403);
  }

  const valid = await verifyPassword(password, [
    doc.get("passwordHash") as string | null,
    doc.get("password") as string | null,
  ]);

  if (!valid) {
    const attempts = Number(doc.get("failedLoginAttempts") ?? 0) + 1;
    const update: Record<string, unknown> = { failedLoginAttempts: attempts };
    if (attempts >= MAX_FAILED_ATTEMPTS) {
      update["lockUntil"] = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
    }
    await UserModel.updateOne({ _id: doc._id }, { $set: update });
    return fail("Invalid email or password", 401);
  }

  if (Number(doc.get("failedLoginAttempts") ?? 0) > 0 || doc.get("lockUntil")) {
    await UserModel.updateOne(
      { _id: doc._id },
      { $set: { failedLoginAttempts: 0, lockUntil: null } },
    );
  }

  const user = sanitizeUser(record);
  await issueSessionCookies(user.id, user.role);
  return ok(user);
}
