import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { CommissionRecordModel } from "@/models";

export async function GET() {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const filter = session.role === "admin" ? {} : { beneficiaryId: session.id };
  const records = await CommissionRecordModel.find(filter, { _id: 0 }).sort({ createdAt: -1 }).lean();
  return ok(records);
}
