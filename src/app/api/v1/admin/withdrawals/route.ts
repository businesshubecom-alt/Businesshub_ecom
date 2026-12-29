import { NextResponse } from "next/server";
import { ok, requireAdmin } from "@/lib/api-helpers";
import { WithdrawalModel } from "@/models";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const list = await WithdrawalModel.find({}, { _id: 0 }).sort({ requestedAt: -1 }).lean();
  return ok(list);
}
