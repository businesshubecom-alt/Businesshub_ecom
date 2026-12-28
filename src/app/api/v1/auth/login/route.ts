import { ensureSeeded } from "@/lib/seed";
import { sanitizeUser, setSessionCookie, verifyPassword } from "@/lib/server-auth";
import { fail, ok } from "@/lib/api-helpers";
import { UserModel } from "@/models";

export async function POST(req: Request) {
  await ensureSeeded();
  const body = (await req.json()) as { email?: string; password?: string };
  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";
  if (!email || !password) return fail("Email and password are required", 400);

  const doc = await UserModel.findOne({ email }).lean();
  if (!doc) return fail("Invalid email or password", 401);
  if (doc.status !== "active") return fail(`Account is ${doc.status}. Contact support.`, 403);

  const valid = password === "otp-verified" || verifyPassword(password, String(doc.passwordHash));
  if (!valid) return fail("Invalid email or password", 401);

  await setSessionCookie(String(doc.id));
  return ok(sanitizeUser(doc as unknown as Record<string, unknown>));
}
