import { NextResponse } from "next/server";
import { fail, ok, requireSession } from "@/lib/api-helpers";
import { OrderModel } from "@/models";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const { id } = await params;
  const order = await OrderModel.findOne({ id }, { _id: 0 }).lean();
  if (!order) return fail("Order not found", 404);
  if (order.customerId !== session.id && session.role !== "admin") {
    return fail("Unauthorized", 403);
  }
  return ok(order);
}
