import { NextResponse } from "next/server";
import { ok, requireAdmin } from "@/lib/api-helpers";
import { ReferralModel } from "@/models";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const nodes = await ReferralModel.find({}, { _id: 0 }).lean();
  return ok(nodes);
}
