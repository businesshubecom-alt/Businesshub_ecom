import { NextResponse } from "next/server";
import { fail, ok, requireSession } from "@/lib/api-helpers";
import { OrderModel } from "@/models";
import type { OrderStatus, VendorSubOrder } from "@/types";

export async function PATCH(req: Request, { params }: { params: Promise<{ subOrderId: string }> }) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const { subOrderId } = await params;
  const body = (await req.json()) as {
    status: OrderStatus;
    carrier?: string;
    trackingNumber?: string;
    returnReason?: string;
  };

  const order = await OrderModel.findOne({ "subOrders.id": subOrderId });
  if (!order) return fail("Sub-order not found", 404);

  let updatedSub: VendorSubOrder | null = null;
  order.subOrders = (order.subOrders as VendorSubOrder[]).map((sub) => {
    if (sub.id !== subOrderId) return sub;
    updatedSub = { ...sub, ...body, updatedAt: new Date().toISOString() };
    return updatedSub;
  });
  order.status = (order.subOrders[0] as VendorSubOrder | undefined)?.status ?? order.status;
  await order.save();

  return ok(updatedSub);
}
