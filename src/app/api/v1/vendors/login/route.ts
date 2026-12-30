import { ensureSeeded } from "@/lib/seed";
import { fail, ok, verifySameOrigin } from "@/lib/api-helpers";
import {
  isUserAccountActive,
  issueSessionCookies,
  sanitizeUser,
  verifyPassword,
} from "@/lib/server-auth";
import {
  checkRateLimit,
  getClientIp,
  normalizeVendorAccountStatus,
  sanitizeVendorForClient,
} from "@/lib/vendor-auth";
import { UserModel, VendorModel } from "@/models";
import { vendorLoginSchema } from "@/validations/schemas";

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

export async function POST(req: Request) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const ip = getClientIp(req);
  if (!checkRateLimit(`vendor-login:${ip}`, 20, 60_000)) {
    return fail("Too many login attempts. Please wait a minute and try again.", 429);
  }

  await ensureSeeded();

  const rawBody = await req.json();
  const parsed = vendorLoginSchema.safeParse(rawBody);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Valid email/mobile and password are required", 400);
  }

  const identifier = parsed.data.identifier.trim();
  const password = parsed.data.password;
  const query = identifier.includes("@")
    ? { email: identifier.toLowerCase() }
    : { phone: identifier };

  const doc = await UserModel.findOne(query);
  if (!doc) return fail("Invalid credentials", 401);

  if (doc.lockUntil && doc.lockUntil > new Date()) {
    return fail("Too many failed login attempts. Please try again in 15 minutes.", 429);
  }

  const record = doc.toObject() as unknown as Record<string, unknown>;
  if (!isUserAccountActive(record)) {
    return fail("Your account is inactive or blocked. Please contact support.", 403);
  }

  const role = String(doc.role ?? "customer");
  const roles = Array.isArray(doc.roles) ? (doc.roles as string[]) : [role];
  if (role !== "vendor" && !roles.includes("vendor")) {
    return fail("This account is not registered as a vendor.", 403);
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
    return fail("Invalid credentials", 401);
  }

  if (Number(doc.get("failedLoginAttempts") ?? 0) > 0 || doc.get("lockUntil")) {
    await UserModel.updateOne(
      { _id: doc._id },
      { $set: { failedLoginAttempts: 0, lockUntil: null } },
    );
  }

  const user = sanitizeUser(record);
  const vendorDoc = await VendorModel.findOne({ userId: user.id }).lean();
  const vendor = vendorDoc
    ? sanitizeVendorForClient(vendorDoc as unknown as Record<string, unknown>)
    : null;
  const accountStatus = vendorDoc
    ? normalizeVendorAccountStatus(vendorDoc as unknown as Record<string, unknown>)
    : "pending_kyc";

  if (accountStatus === "inactive") {
    return fail("Your vendor account is inactive. Please contact Bzness Hub support.", 403);
  }

  await issueSessionCookies(user.id, user.role);
  return ok({
    user,
    vendor,
    redirectTo: accountStatus === "approved" ? "/vendor/dashboard" : "/vendor/kyc-status",
  });
}
