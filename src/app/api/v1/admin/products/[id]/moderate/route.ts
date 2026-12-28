import { NextResponse } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api-helpers";
import { ProductModel } from "@/models";
import type { VendorOffer } from "@/types";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;
  const { id } = await params;
  const body = (await req.json()) as { approvalStatus: "approved" | "rejected" };
  const product = await ProductModel.findOne({ id });
  if (!product) return fail("Product not found", 404);
  product.approvalStatus = body.approvalStatus;
  product.offers = ((product.offers ?? []) as VendorOffer[]).map((o) => ({
    ...o,
    status: body.approvalStatus,
  }));
  await product.save();
  const { _id, ...rest } = product.toObject();
  return ok(rest);
}
