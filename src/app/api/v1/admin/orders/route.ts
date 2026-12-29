import { NextResponse } from "next/server";
import { ok, requireAdmin } from "@/lib/api-helpers";
import { OrderModel } from "@/models";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const orders = await OrderModel.find({}, { _id: 0 }).sort({ createdAt: -1 }).lean();
  return ok(orders);
}
