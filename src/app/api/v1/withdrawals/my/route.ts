import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { WithdrawalModel } from "@/models";

export async function GET() {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const list = await WithdrawalModel.find({ userId: session.id }, { _id: 0 }).sort({ requestedAt: -1 }).lean();
  return ok(list);
}
