import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { CartModel } from "@/models";

export async function GET() {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const doc = await CartModel.findOne({ userId: session.id }, { _id: 0 }).lean();
  return ok(doc?.items ?? []);
}

export async function DELETE() {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  await CartModel.findOneAndUpdate({ userId: session.id }, { $set: { items: [] } }, { upsert: true });
  return ok([]);
}
