import { NextResponse } from "next/server";
import { ok, requireAdmin } from "@/lib/api-helpers";
import { sanitizeUser } from "@/lib/server-auth";
import { UserModel } from "@/models";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const users = await UserModel.find({}, { _id: 0, passwordHash: 0, password: 0 }).lean();
  return ok(users.map((u) => sanitizeUser(u as unknown as Record<string, unknown>)));
}
