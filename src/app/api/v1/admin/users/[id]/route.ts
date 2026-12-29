import { NextResponse } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api-helpers";
import { sanitizeUser } from "@/lib/server-auth";
import { UserModel } from "@/models";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const body = (await req.json()) as { status?: string; role?: string };
  const updated = await UserModel.findOneAndUpdate(
    { id },
    {
      $set: {
        ...(body.status ? { status: body.status } : {}),
        ...(body.role ? { role: body.role, roles: [body.role] } : {}),
      },
    },
    { new: true, projection: { _id: 0, passwordHash: 0 } },
  ).lean();
  if (!updated) return fail("User not found", 404);
  return ok(sanitizeUser(updated as unknown as Record<string, unknown>));
}
