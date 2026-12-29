import { NextResponse } from "next/server";
import { fail, ok, requireSession } from "@/lib/api-helpers";
import { isVendorApprovedAndActive } from "@/lib/vendor-auth";
import { OrderModel, VendorModel } from "@/models";
import type { MasterOrder } from "@/types";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;

  const { id } = await params;
  const isAdmin = session.role === "admin" || session.roles.includes("admin");

  if (!isAdmin) {
    const vendorDoc = await VendorModel.findOne({ id, userId: session.id }).lean();
    if (!vendorDoc) return fail("Not authorized to view these vendor orders.", 403);
    if (!isVendorApprovedAndActive(vendorDoc as unknown as Record<string, unknown>)) {
      return fail("Vendor approval is required to access orders.", 403);
    }
  }

  const orders = (await OrderModel.find({ "subOrders.vendorId": id }, { _id: 0 }).lean()) as unknown as MasterOrder[];
  const subOrders = orders.flatMap((o) => o.subOrders.filter((s) => s.vendorId === id));
  return ok(subOrders);
}
