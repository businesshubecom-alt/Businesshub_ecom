import { NextResponse } from "next/server";
import { fail, ok, requireApprovedVendor } from "@/lib/api-helpers";
import { ProductApprovalHistoryModel, ProductModel } from "@/models";
import type { VendorOffer } from "@/types";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireApprovedVendor();
  if (ctx instanceof NextResponse) return ctx;

  const { id } = await params;
  const doc = await ProductModel.findOne({ id }, { _id: 0 }).lean();
  if (!doc) return fail("Product not found", 404);

  const offers = (doc.offers ?? []) as VendorOffer[];
  const owns = doc.vendorId === ctx.vendorId || offers.some((o) => o.vendorId === ctx.vendorId);
  if (!owns) return fail("You are not authorized to view this product.", 403);

  const history = await ProductApprovalHistoryModel.find({ productId: id }, { _id: 0 })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  return ok({ ...doc, approvalHistory: history });
}
