import { ensureSeeded } from "@/lib/seed";
import { sanitizeUser, setSessionCookie } from "@/lib/server-auth";
import { fail, ok } from "@/lib/api-helpers";
import { UserModel } from "@/models";

export async function POST(req: Request) {
  await ensureSeeded();
  const body = (await req.json()) as { email?: string; otp?: string };
  const email = body.email?.trim().toLowerCase() ?? "";
  const otp = body.otp ?? "";
  if (!email || !/^\d{6}$/.test(otp)) return fail("Valid email and 6-digit OTP are required", 400);

  const doc = await UserModel.findOne({ email }).lean();
  if (!doc) return fail("Account not found for OTP verification.", 404);

  await setSessionCookie(String(doc.id));
  return ok(sanitizeUser(doc as unknown as Record<string, unknown>));
}
