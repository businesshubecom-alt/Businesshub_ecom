import { NextResponse } from "next/server";
import { fail, ok, requireSession, verifySameOrigin } from "@/lib/api-helpers";
import { isVendorApprovedAndActive } from "@/lib/vendor-auth";
import { ProductModel, VendorModel } from "@/models";
import type { ProductImageAsset, VendorOffer } from "@/types";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; imageId: string }> },
) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const session = await requireSession();
  if (session instanceof NextResponse) return session;

  const { id, imageId } = await params;
  const product = await ProductModel.findOne({ id });
  if (!product) return fail("Product not found", 404);

  const isAdmin = session.role === "admin" || session.roles.includes("admin");
  if (!isAdmin) {
    const vendorDoc = await VendorModel.findOne({ userId: session.id }).lean();
    if (!vendorDoc || !isVendorApprovedAndActive(vendorDoc as unknown as Record<string, unknown>)) {
      return fail("Approved vendor authorization is required.", 403);
    }
    const owns =
      product.vendorId === String(vendorDoc.id) ||
      ((product.offers ?? []) as VendorOffer[]).some((o) => o.vendorId === String(vendorDoc.id));
    if (!owns) return fail("Not authorized to delete this product's images.", 403);
  }

  const assets = (product.imageAssets ?? []) as ProductImageAsset[];
  const removed = assets.find((a) => a.id === imageId);
  if (!removed) return fail("Image not found", 404);

  const remaining = assets
    .filter((a) => a.id !== imageId)
    .map((a, idx) => ({ ...a, sortOrder: idx }));
  if (remaining.length > 0 && !remaining.some((a) => a.isFeatured)) {
    remaining[0]!.isFeatured = true;
  }

  product.imageAssets = remaining;
  product.images = remaining.map((a) => a.url);
  const featured = remaining.find((a) => a.isFeatured);
  product.featuredImage = featured ? { url: featured.url, publicId: featured.publicId } : null;
  product.updatedAt = new Date().toISOString();
  await product.save();

  return ok({ deleted: true, removedPublicId: removed.publicId || null });
}
