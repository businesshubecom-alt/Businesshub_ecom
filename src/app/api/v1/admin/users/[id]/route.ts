import { NextResponse } from "next/server";
import { fail, ok, requireAdmin, verifySameOrigin } from "@/lib/api-helpers";
import { revokeAllUserRefreshTokens, sanitizeUser } from "@/lib/server-auth";
import { UserModel } from "@/models";
import type { AccountStatus, UserRole } from "@/types";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const { id } = await params;
  const body = (await req.json()) as {
    status?: AccountStatus;
    isActive?: boolean;
    isBlocked?: boolean;
    role?: UserRole;
  };

  const existing = await UserModel.findOne({ id }).lean();
  if (!existing) return fail("User not found", 404);

  const nextIsBlocked = body.isBlocked ?? (body.status === "suspended" ? true : Boolean(existing.isBlocked));
  const nextIsActive =
    body.isActive ?? (body.status === "inactive" ? false : body.status === "active" ? true : existing.isActive !== false);
  const nextStatus: AccountStatus =
    body.status ?? (nextIsBlocked ? "suspended" : nextIsActive ? "active" : "inactive");

  const nextRole = body.role ?? (existing.role as UserRole);
  const nextRoles: UserRole[] =
    nextRole === "admin" ? ["admin"] : nextRole === "vendor" ? ["customer", "vendor"] : ["customer"];

  const updated = await UserModel.findOneAndUpdate(
    { id },
    {
      $set: {
        status: nextStatus,
        isActive: nextIsActive,
        isBlocked: nextIsBlocked,
        role: nextRole,
        roles: nextRoles,
      },
    },
    { new: true, projection: { _id: 0, passwordHash: 0, password: 0 } },
  ).lean();

  if (!updated) return fail("User not found", 404);

  if (!nextIsActive || nextIsBlocked) {
    await revokeAllUserRefreshTokens(id);
  }

  return ok(sanitizeUser(updated as unknown as Record<string, unknown>));
}
