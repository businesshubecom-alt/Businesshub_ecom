import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { OrderModel } from "@/models";

export async function GET() {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const orders = await OrderModel.find({ customerId: session.id }, { _id: 0 }).sort({ createdAt: -1 }).lean();
  return ok(orders);
}
