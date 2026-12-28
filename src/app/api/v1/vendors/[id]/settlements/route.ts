import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { SettlementModel } from "@/models";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const { id } = await params;
  const settlements = await SettlementModel.find({ vendorId: id }, { _id: 0 }).lean();
  return ok(settlements);
}
