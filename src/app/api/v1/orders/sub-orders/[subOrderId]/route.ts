import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireSession, verifySameOrigin } from "@/lib/api-helpers";
import { isVendorApprovedAndActive } from "@/lib/vendor-auth";
import { NotificationModel, OrderModel, VendorModel } from "@/models";
import type { OrderStatus, VendorSubOrder } from "@/types";

export async function PATCH(req: Request, { params }: { params: Promise<{ subOrderId: string }> }) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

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

  const targetSub = (order.subOrders as VendorSubOrder[]).find((s) => s.id === subOrderId);
  if (!targetSub) return fail("Sub-order not found", 404);

  const isAdmin = session.role === "admin" || session.roles.includes("admin");
  if (!isAdmin) {
    const vendorDoc = await VendorModel.findOne({ id: targetSub.vendorId, userId: session.id }).lean();
    if (!vendorDoc) return fail("You are not authorized to update another vendor's order.", 403);
    if (!isVendorApprovedAndActive(vendorDoc as unknown as Record<string, unknown>)) {
      return fail("Vendor approval is required to manage orders.", 403);
    }
  }

  let updatedSub: VendorSubOrder | null = null;
  const now = new Date().toISOString();
  order.subOrders = (order.subOrders as VendorSubOrder[]).map((sub) => {
    if (sub.id !== subOrderId) return sub;
    updatedSub = {
      ...sub,
      status: body.status,
      ...(body.carrier !== undefined ? { carrier: body.carrier } : {}),
      ...(body.trackingNumber !== undefined ? { trackingNumber: body.trackingNumber } : {}),
      ...(body.returnReason !== undefined ? { returnReason: body.returnReason } : {}),
      updatedAt: now,
    };
    return updatedSub;
  });
  order.status = (order.subOrders[0] as VendorSubOrder | undefined)?.status ?? order.status;
  await order.save();

  const vendorDoc = await VendorModel.findOne({ id: targetSub.vendorId }, { userId: 1 }).lean();
  if (vendorDoc?.userId) {
    await NotificationModel.create({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: String(vendorDoc.userId),
      vendorId: targetSub.vendorId,
      type: "order",
      title: `Order ${targetSub.subOrderNumber} updated`,
      message: `Sub-order status changed to "${body.status}".`,
      isRead: false,
      createdAt: now,
    }).catch(() => {});
  }

  return ok(updatedSub);
}
