import { NextResponse } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api-helpers";
import { MembershipPlanModel } from "@/models";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const body = (await req.json()) as { isActive?: boolean };
  const updated = await MembershipPlanModel.findOneAndUpdate(
    { id },
    { $set: { isActive: Boolean(body.isActive) } },
    { new: true, projection: { _id: 0 } },
  ).lean();
  if (!updated) return fail("Plan not found", 404);
  return ok(updated);
}
