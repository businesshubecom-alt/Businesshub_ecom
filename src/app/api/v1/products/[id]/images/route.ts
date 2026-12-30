import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireSession, verifySameOrigin } from "@/lib/api-helpers";
import { isVendorApprovedAndActive } from "@/lib/vendor-auth";
import { ProductModel, VendorModel } from "@/models";
import type { ProductImageAsset, VendorOffer } from "@/types";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const session = await requireSession();
  if (session instanceof NextResponse) return session;

  const { id } = await params;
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
    if (!owns) return fail("Not authorized to modify this product's images.", 403);
  }

  const body = (await req.json()) as {
    url?: string;
    publicId?: string;
    isFeatured?: boolean;
  };
  const url = String(body.url ?? "").trim();
  if (!url) return fail("Image URL is required", 400);

  const assets = ((product.imageAssets ?? []) as ProductImageAsset[]).map((a) => ({
    ...a,
    isFeatured: body.isFeatured ? false : a.isFeatured,
  }));
  const newAsset: ProductImageAsset = {
    id: `img-${crypto.randomUUID().slice(0, 8)}`,
    url,
    publicId: String(body.publicId ?? ""),
    sortOrder: assets.length,
    isFeatured: Boolean(body.isFeatured) || assets.length === 0,
  };
  assets.push(newAsset);

  product.imageAssets = assets;
  product.images = assets.map((a) => a.url);
  if (newAsset.isFeatured) {
    product.featuredImage = { url: newAsset.url, publicId: newAsset.publicId };
  }
  product.updatedAt = new Date().toISOString();
  await product.save();
  return ok(newAsset, 201);
}
