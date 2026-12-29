import { ensureSeeded } from "@/lib/seed";
import { fail, ok, verifySameOrigin } from "@/lib/api-helpers";
import { hashPassword, revokeAllUserRefreshTokens } from "@/lib/server-auth";
import { UserModel } from "@/models";

const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,72}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

export async function POST(req: Request) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  await ensureSeeded();
  const body = (await req.json()) as {
    email?: string;
    phone?: string;
    newPassword?: string;
  };

  const email = body.email?.trim().toLowerCase() ?? "";
  const phone = body.phone?.trim() ?? "";
  const newPassword = body.newPassword ?? "";

  if (!email || !PHONE_REGEX.test(phone)) {
    return fail("Valid account email and registered 10-digit mobile number are required.", 400);
  }
  if (!STRONG_PASSWORD_REGEX.test(newPassword)) {
    return fail(
      "New password must be 8-72 characters with uppercase, lowercase, number, and special character.",
      400,
    );
  }

  const userDoc = await UserModel.findOne({ email, phone }).lean();
  if (!userDoc) {
    return fail("No account matched the provided email and mobile number.", 404);
  }

  const nextHash = await hashPassword(newPassword);
  await UserModel.updateOne(
    { _id: userDoc._id },
    {
      $set: {
        passwordHash: nextHash,
        failedLoginAttempts: 0,
        lockUntil: null,
      },
      $unset: { password: "" },
    },
  );

  await revokeAllUserRefreshTokens(String(userDoc.id));

  return ok({ message: "Password updated in database. You can sign in now." });
}
