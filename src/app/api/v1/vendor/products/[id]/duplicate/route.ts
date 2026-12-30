import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireApprovedVendor, verifySameOrigin } from "@/lib/api-helpers";
import { generateProductSlug, generateSkuCandidate } from "@/lib/product-pricing";
import { ProductApprovalHistoryModel, ProductModel } from "@/models";
import type { ProductVariant, VendorOffer } from "@/types";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const ctx = await requireApprovedVendor();
  if (ctx instanceof NextResponse) return ctx;

  const { id } = await params;
  const source = await ProductModel.findOne({ id }).lean();
  if (!source) return fail("Product not found", 404);

  const offers = (source.offers ?? []) as VendorOffer[];
  const owns = source.vendorId === ctx.vendorId || offers.some((o) => o.vendorId === ctx.vendorId);
  if (!owns) return fail("You are not authorized to duplicate another vendor's product.", 403);

  const newId = `prod-${crypto.randomUUID().slice(0, 8)}`;
  const copyName = `${source.name} (Copy)`;
  const newSku = generateSkuCandidate(copyName, String(source.categorySlug));
  const newSlug = `${generateProductSlug(source.name)}-${crypto.randomUUID().slice(0, 5)}`;

  const nextOffers: VendorOffer[] = offers
    .filter((o) => o.vendorId === ctx.vendorId)
    .map((o) => ({
      ...o,
      id: `offer-${crypto.randomUUID().slice(0, 6)}`,
      productId: newId,
      sku: newSku,
      status: "pending",
      isActive: false,
    }));

  const nextVariants: ProductVariant[] = ((source.variants ?? []) as ProductVariant[]).map((v, idx) => ({
    ...v,
    id: `var-${crypto.randomUUID().slice(0, 6)}`,
    sku: `${newSku}-V${idx + 1}`,
  }));

  const { _id: sourceOid, ...sourceData } = source as unknown as Record<string, unknown>;
  void sourceOid;

  const created = await ProductModel.create({
    ...sourceData,
    id: newId,
    name: copyName,
    slug: newSlug,
    sku: newSku,
    vendorId: ctx.vendorId,
    offers: nextOffers,
    variants: nextVariants,
    reviews: [],
    ratingAvg: 0,
    ratingCount: 0,
    soldCount: 0,
    isFeatured: false,
    isTrending: false,
    isSpecialList: false,
    isEnabled: false,
    status: "draft",
    approvalStatus: "pending",
    rejectionReason: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  await ProductApprovalHistoryModel.create({
    id: `pah-${crypto.randomUUID().slice(0, 8)}`,
    productId: newId,
    action: "draft_saved",
    previousStatus: "",
    nextStatus: "draft",
    reason: `Duplicated from ${source.id}`,
    actorUserId: ctx.user.id,
    actorRole: "vendor",
    createdAt: new Date().toISOString(),
  });

  const { _id, ...rest } = created.toObject();
  void _id;
  return ok(rest, 201);
}
