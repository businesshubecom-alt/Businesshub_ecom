import { NextResponse } from "next/server";
import { fail, ok, requireApprovedVendor, verifySameOrigin } from "@/lib/api-helpers";
import { ProductModel } from "@/models";
import type { ProductReview, VendorOffer } from "@/types";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ productId: string; reviewId: string }> },
) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const ctx = await requireApprovedVendor();
  if (ctx instanceof NextResponse) return ctx;

  const { productId, reviewId } = await params;
  const product = await ProductModel.findOne({ id: productId });
  if (!product) return fail("Product not found", 404);

  const offers = (product.offers ?? []) as VendorOffer[];
  const owns = product.vendorId === ctx.vendorId || offers.some((o) => o.vendorId === ctx.vendorId);
  if (!owns) return fail("You are not authorized to respond to this review.", 403);

  const body = (await req.json().catch(() => ({}))) as {
    vendorReply?: string;
    status?: "approved" | "rejected";
  };

  const reviews = (product.reviews ?? []) as ProductReview[];
  let found = false;
  product.reviews = reviews.map((r) => {
    if (r.id !== reviewId) return r;
    found = true;
    return {
      ...r,
      ...(typeof body.vendorReply === "string" ? { vendorReply: body.vendorReply.trim() } : {}),
      ...(body.status === "approved" || body.status === "rejected"
        ? {
            status: body.status,
            moderatedBy: ctx.user.id,
            moderatedAt: new Date().toISOString(),
          }
        : {}),
    };
  });

  if (!found) return fail("Review not found", 404);
  product.updatedAt = new Date().toISOString();
  await product.save();
  return ok({ updated: true });
}
