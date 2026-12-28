import { NextResponse } from "next/server";
import { ok, requireAdmin } from "@/lib/api-helpers";
import { ProductModel } from "@/models";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const products = await ProductModel.find({}, { _id: 0 }).lean();
  return ok(products);
}
