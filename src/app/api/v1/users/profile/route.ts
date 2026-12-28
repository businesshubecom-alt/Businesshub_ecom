import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { sanitizeUser } from "@/lib/server-auth";
import { UserModel } from "@/models";

export async function PATCH(req: Request) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const body = (await req.json()) as { fullName?: string; phone?: string; avatarUrl?: string | null };
  const updated = await UserModel.findOneAndUpdate(
    { id: session.id },
    {
      $set: {
        ...(body.fullName !== undefined ? { fullName: body.fullName } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.avatarUrl !== undefined ? { avatarUrl: body.avatarUrl } : {}),
      },
    },
    { new: true },
  ).lean();
  return ok(sanitizeUser(updated as unknown as Record<string, unknown>));
}
