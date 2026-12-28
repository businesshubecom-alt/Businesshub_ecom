import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { OrderModel } from "@/models";
import type { MasterOrder } from "@/types";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const { id } = await params;
  const orders = (await OrderModel.find({}, { _id: 0 }).lean()) as unknown as MasterOrder[];
  const subOrders = orders.flatMap((o) => o.subOrders.filter((s) => s.vendorId === id));
  return ok(subOrders);
}
