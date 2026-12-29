import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { SubscriptionModel } from "@/models";

export async function GET() {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const sub = await SubscriptionModel.findOne({ userId: session.id }, { _id: 0 }).lean();
  return ok(sub ?? null);
}
