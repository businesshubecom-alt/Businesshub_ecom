import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { fail, ok, requireSession, verifySameOrigin } from "@/lib/api-helpers";
import { isCategoryEffectivelyActive, validateCategoryAttributes } from "@/lib/category-helpers";
import { calculateProductPricing, generateProductSlug } from "@/lib/product-pricing";
import { getProductSettings } from "@/lib/product-settings";
import { sanitizeRichHtml, stripHtmlToText } from "@/lib/sanitize-html";
import { isVendorApprovedAndActive } from "@/lib/vendor-auth";
import {
  BrandModel,
  CategoryModel,
  ProductApprovalHistoryModel,
  ProductModel,
  VendorModel,
} from "@/models";
import type { CategoryAttribute, ProductVariant, VendorOffer } from "@/types";
import { fullProductSchema } from "@/validations/schemas";

function resolveInheritedAttributes(
  target: Record<string, unknown>,
  byId: Map<string, Record<string, unknown>>,
): CategoryAttribute[] {
  const chain: Array<Record<string, unknown>> = [];
  const visited = new Set<string>();
  let curr: Record<string, unknown> | undefined = target;
  while (curr && !visited.has(String(curr["id"]))) {
    visited.add(String(curr["id"]));
    chain.unshift(curr);
    const parentId: unknown = curr["parentCategory"];
    curr = typeof parentId === "string" && parentId ? byId.get(parentId) : undefined;
  }
  const merged = new Map<string, CategoryAttribute>();
  for (const node of chain) {
    const attrs = Array.isArray(node["attributes"]) ? (node["attributes"] as CategoryAttribute[]) : [];
    for (const attr of attrs) merged.set(attr.name, attr);
  }
  return Array.from(merged.values());
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const { id } = await params;
  const doc = await ProductModel.findOne({ id }, { _id: 0 }).lean();
  if (!doc) return fail("Product not found", 404);
  return ok(doc);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const session = await requireSession();
  if (session instanceof NextResponse) return session;

  const { id } = await params;
  const existing = await ProductModel.findOne({ id });
  if (!existing) return fail("Product not found", 404);

  const isAdmin = session.role === "admin" || session.roles.includes("admin");
  let authVendorId = "";
  let authVendorName = "Vendor";
  let authVendorSlug = "vendor";
  let authVendorRating = 0;

  if (!isAdmin) {
    const vendorDoc = await VendorModel.findOne({ userId: session.id }).lean();
    if (!vendorDoc || !isVendorApprovedAndActive(vendorDoc as unknown as Record<string, unknown>)) {
      return fail("Approved vendor authorization is required to edit products.", 403);
    }
    authVendorId = String(vendorDoc.id);
    authVendorName = String(vendorDoc.storeName);
    authVendorSlug = String(vendorDoc.storeSlug);
    authVendorRating = Number(vendorDoc.ratingAvg ?? 0);

    const offers = (existing.offers ?? []) as VendorOffer[];
    const owns = existing.vendorId === authVendorId || offers.some((o) => o.vendorId === authVendorId);
    if (!owns) {
      return fail("You are not authorized to edit another vendor's product.", 403);
    }
  }

  const rawBody = (await req.json()) as Record<string, unknown>;
  const isFullPayload =
    rawBody["sellingPriceRupees"] !== undefined ||
    rawBody["submitAction"] !== undefined ||
    rawBody["mrpRupees"] !== undefined;

  const parsed = isFullPayload ? fullProductSchema.safeParse(rawBody) : null;
  if (parsed && !parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid product update data", 400);
  }

  const settings = await getProductSettings();
  const rawCategories = (await CategoryModel.find({}, { _id: 0 }).lean()) as unknown as Array<
    Record<string, unknown>
  >;
  const catById = new Map(rawCategories.map((c) => [String(c["id"]), c]));

  const nextCategoryId = parsed?.data.categoryId || (rawBody["categoryId"] ? String(rawBody["categoryId"]) : String(existing.categoryId));
  const cat = catById.get(nextCategoryId);
  if (cat) {
    if (!isCategoryEffectivelyActive(String(cat["id"]), catById)) {
      return fail("Cannot assign product to an inactive category.", 400);
    }
    existing.categoryId = String(cat["id"]);
    existing.categoryName = String(cat["name"]);
    existing.categorySlug = String(cat["slug"]);
  }

  let attributeTarget: Record<string, unknown> | undefined = cat;
  const reqSubRaw = parsed ? parsed.data.subcategoryId : rawBody["subcategoryId"];
  if (reqSubRaw !== undefined) {
    const reqSubId = String(reqSubRaw ?? "").trim();
    if (!reqSubId) {
      existing.subcategoryId = undefined;
      existing.subcategoryName = undefined;
    } else {
      const subDoc = catById.get(reqSubId);
      if (subDoc) {
        if (!isCategoryEffectivelyActive(String(subDoc["id"]), catById)) {
          return fail("Cannot assign product to an inactive subcategory.", 400);
        }
        existing.subcategoryId = String(subDoc["id"]);
        existing.subcategoryName = String(subDoc["name"]);
        attributeTarget = subDoc;
      }
    }
  }

  const submitAction = parsed?.data.submitAction ?? "submit";
  const attrsPayload = parsed ? parsed.data.attributes : rawBody["attributes"];
  if (attrsPayload !== undefined && attributeTarget) {
    const attrSchema = resolveInheritedAttributes(attributeTarget, catById);
    const attrValidation = validateCategoryAttributes(
      submitAction === "draft" ? attrSchema.map((a) => ({ ...a, required: false })) : attrSchema,
      attrsPayload as Record<string, unknown>,
    );
    if (!attrValidation.valid) {
      return fail(attrValidation.message ?? "Invalid category attributes", 400);
    }
    existing.attributes = attrValidation.normalized;
    const specs: Record<string, string> = {
      ...(typeof existing.specifications === "object" && existing.specifications
        ? (existing.specifications as Record<string, string>)
        : {}),
      SKU: String(parsed?.data.sku || rawBody["sku"] || existing.sku || "SKU"),
    };
    for (const attr of attrSchema) {
      const val = attrValidation.normalized[attr.name];
      if (val !== undefined) specs[attr.label] = Array.isArray(val) ? val.join(", ") : String(val);
    }
    existing.specifications = specs;
  }

  const brandId = parsed?.data.brandId || (rawBody["brandId"] ? String(rawBody["brandId"]) : "");
  if (brandId) {
    const brand = await BrandModel.findOne({ id: brandId }).lean();
    if (brand) {
      existing.brandId = brand.id;
      existing.brandName = brand.name;
    }
  }

  const prevStatus = String(existing.status ?? existing.approvalStatus ?? "pending");
  const offers = (existing.offers ?? []) as VendorOffer[];
  const vendorId = isAdmin ? String(existing.vendorId ?? offers[0]?.vendorId ?? "") : authVendorId;
  const existingOffer = offers.find((o) => o.vendorId === vendorId);

  if (parsed) {
    const nextSku = (parsed.data.sku || String(existing.sku ?? existingOffer?.sku ?? "")).trim().toUpperCase();
    if (nextSku && nextSku !== existing.sku) {
      const dup = await ProductModel.findOne({ id: { $ne: id }, $or: [{ sku: nextSku }, { "variants.sku": nextSku }] }, { id: 1 }).lean();
      if (dup) return fail(`SKU "${nextSku}" is already in use by another product.`, 409);
      existing.sku = nextSku;
    }

    const sellingPricePaise = Math.round(parsed.data.sellingPriceRupees * 100);
    const mrpPaise = Math.round((parsed.data.mrpRupees || parsed.data.sellingPriceRupees) * 100);
    const taxClass =
      settings.taxClasses.find((t) => t.code === parsed.data.taxClass) ?? settings.taxClasses[0]!;
    const calc = calculateProductPricing({
      mrpPaise,
      sellingPricePaise,
      gstPercent: taxClass.gstPercent,
      taxMode: settings.taxMode,
      commissionPercent: settings.defaultCommissionPercent,
      tcsPercent: settings.tcsPercent,
      tdsPercent: settings.tdsPercent,
    });

    const variantSkuSet = new Set<string>(nextSku ? [nextSku] : []);
    const variants: ProductVariant[] = [];
    for (const v of parsed.data.variants) {
      const vSku = v.sku.trim().toUpperCase();
      if (variantSkuSet.has(vSku)) {
        return fail(`Duplicate variant SKU "${vSku}".`, 400);
      }
      variantSkuSet.add(vSku);
      variants.push({
        id: v.id || `var-${crypto.randomUUID().slice(0, 6)}`,
        sku: vSku,
        label: v.label,
        attributes: v.attributes ?? {},
        mrpPaise: v.mrpRupees ? Math.round(v.mrpRupees * 100) : mrpPaise,
        pricePaise: Math.round(v.priceRupees * 100),
        stock: v.stock,
        ...(v.imageUrl ? { imageUrl: v.imageUrl } : {}),
        ...(v.imagePublicId ? { imagePublicId: v.imagePublicId } : {}),
        isActive: v.isActive !== false,
      });
    }

    const shortHtml = sanitizeRichHtml(parsed.data.shortDescription);
    const fullHtml = sanitizeRichHtml(parsed.data.fullDescription);
    const allImageUrls: string[] = [];
    if (parsed.data.featuredImage?.url) allImageUrls.push(parsed.data.featuredImage.url);
    for (const a of parsed.data.imageAssets) {
      if (a.url && !allImageUrls.includes(a.url)) allImageUrls.push(a.url);
    }

    existing.name = parsed.data.name;
    existing.slug = generateProductSlug(parsed.data.slug || parsed.data.name) || existing.slug;
    existing.isEnabled = parsed.data.isEnabled;
    existing.attributeSetId = parsed.data.attributeSetId;
    existing.shortDescription = shortHtml;
    existing.fullDescription = fullHtml;
    existing.description = stripHtmlToText(fullHtml || shortHtml);
    if (allImageUrls.length) existing.images = allImageUrls;
    existing.featuredImage = parsed.data.featuredImage ?? existing.featuredImage;
    existing.imageAssets = parsed.data.imageAssets;
    existing.video = parsed.data.video?.url ? parsed.data.video : null;
    existing.pricing = {
      mrpPaise: calc.mrpPaise,
      sellingPricePaise: calc.sellingPricePaise,
      discountPaise: calc.discountPaise,
      discountPercent: calc.discountPercent,
      finalPricePaise: calc.finalPricePaise,
      taxMode: calc.taxMode,
    };
    existing.tax = {
      taxClass: taxClass.code,
      gstPercent: taxClass.gstPercent,
      taxableValuePaise: calc.taxableValuePaise,
      gstAmountPaise: calc.gstAmountPaise,
      tcsPercent: calc.tcsPercent,
      tcsAmountPaise: calc.tcsAmountPaise,
      tdsPercent: calc.tdsPercent,
      tdsAmountPaise: calc.tdsAmountPaise,
      hsnCode: parsed.data.hsnCode,
    };
    existing.commission = {
      ratePercent: calc.commissionPercent,
      amountPaise: calc.commissionAmountPaise,
      vendorSettlementPaise: calc.vendorSettlementPaise,
    };
    existing.inventory = {
      quantity: parsed.data.quantity,
      stockStatus: parsed.data.stockStatus,
      lowStockThreshold: parsed.data.lowStockThreshold,
      weightGrams: parsed.data.weightGrams,
      purchaseLimitPerCustomer: parsed.data.purchaseLimitPerCustomer,
      warehouse: parsed.data.warehouse,
    };
    existing.visibility = parsed.data.visibility;
    existing.countryOfManufacture = parsed.data.countryOfManufacture;
    existing.returnPolicy =
      settings.returnPolicies.find((r) => r.code === parsed.data.returnPolicyCode) ?? existing.returnPolicy;
    existing.refundEligible = parsed.data.refundEligible;
    existing.regardingPrizeMoney = parsed.data.regardingPrizeMoney;
    existing.relatedProductIds = parsed.data.relatedProductIds.filter((rid) => rid !== id).slice(0, 10);
    existing.upSellProductIds = parsed.data.upSellProductIds.filter((rid) => rid !== id).slice(0, 10);
    existing.crossSellProductIds = parsed.data.crossSellProductIds.filter((rid) => rid !== id).slice(0, 10);
    existing.seo = {
      metaTitle: (parsed.data.seo.metaTitle || parsed.data.name).slice(0, 60),
      metaKeywords: parsed.data.seo.metaKeywords.slice(0, 250),
      metaDescription: parsed.data.seo.metaDescription.slice(0, 150),
      canonicalUrl: parsed.data.seo.canonicalUrl || `/product/${existing.slug}`,
    };
    existing.remarks = parsed.data.remarks;
    existing.tags = parsed.data.tags;
    if (variants.length) existing.variants = variants;

    if (submitAction === "draft") {
      existing.status = "draft";
    } else if (!isAdmin && (prevStatus === "draft" || prevStatus === "rejected")) {
      existing.status = settings.autoApproveProducts ? "approved" : "pending";
      existing.approvalStatus = settings.autoApproveProducts ? "approved" : "pending";
      existing.rejectionReason = null;
    }

    const updatedOffer: VendorOffer = {
      id: existingOffer?.id ?? `offer-${crypto.randomUUID().slice(0, 6)}`,
      productId: id,
      vendorId,
      vendorName: isAdmin ? (existingOffer?.vendorName ?? "Vendor") : authVendorName,
      vendorSlug: isAdmin ? (existingOffer?.vendorSlug ?? "vendor") : authVendorSlug,
      vendorRating: existingOffer?.vendorRating ?? authVendorRating,
      pricePaise: calc.sellingPricePaise,
      discountPercent: calc.discountPercent,
      stock: parsed.data.quantity,
      deliveryChargePaise: Math.round(parsed.data.deliveryChargeRupees * 100),
      estimatedDeliveryDays: parsed.data.estimatedDeliveryDays,
      sku: nextSku || "SKU",
      status: existingOffer?.status ?? (existing.approvalStatus as VendorOffer["status"]),
      isActive: parsed.data.isEnabled,
    };
    existing.offers = existingOffer
      ? offers.map((o) => (o.vendorId === vendorId ? updatedOffer : o))
      : [...offers, updatedOffer];
  } else {
    existing.name = String(rawBody["name"] ?? existing.name);
    existing.description = String(rawBody["description"] ?? existing.description);
    if (Array.isArray(rawBody["images"]) && rawBody["images"].length) {
      existing.images = rawBody["images"] as string[];
    }
    const newOffer: VendorOffer = {
      id: existingOffer?.id ?? `offer-${crypto.randomUUID().slice(0, 6)}`,
      productId: id,
      vendorId,
      vendorName: isAdmin ? String(rawBody["vendorName"] ?? existingOffer?.vendorName ?? "Vendor") : authVendorName,
      vendorSlug: isAdmin
        ? String(rawBody["vendorName"] ?? "vendor").toLowerCase().replace(/\s+/g, "-")
        : authVendorSlug,
      vendorRating: existingOffer?.vendorRating ?? authVendorRating,
      pricePaise: Number(rawBody["pricePaise"] ?? existingOffer?.pricePaise ?? 0),
      discountPercent: Number(rawBody["discountPercent"] ?? existingOffer?.discountPercent ?? 0),
      stock: Number(rawBody["stock"] ?? existingOffer?.stock ?? 0),
      deliveryChargePaise: Number(rawBody["deliveryChargePaise"] ?? existingOffer?.deliveryChargePaise ?? 0),
      estimatedDeliveryDays: String(rawBody["estimatedDeliveryDays"] ?? existingOffer?.estimatedDeliveryDays ?? "2–4 days"),
      sku: String(rawBody["sku"] ?? existingOffer?.sku ?? "SKU"),
      status: existingOffer?.status ?? "pending",
      isActive: true,
    };
    existing.offers = existingOffer
      ? offers.map((o) => (o.vendorId === vendorId ? newOffer : o))
      : [...offers, newOffer];
  }

  existing.updatedAt = new Date().toISOString();
  await existing.save();

  await ProductApprovalHistoryModel.create({
    id: `pah-${crypto.randomUUID().slice(0, 8)}`,
    productId: id,
    action: submitAction === "draft" ? "draft_saved" : "updated",
    previousStatus: prevStatus,
    nextStatus: String(existing.status ?? existing.approvalStatus),
    reason: null,
    actorUserId: session.id,
    actorRole: session.role,
    createdAt: new Date().toISOString(),
  });

  const { _id, ...rest } = existing.toObject();
  void _id;
  return ok(rest);
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const session = await requireSession();
  if (session instanceof NextResponse) return session;

  const { id } = await params;
  const existing = await ProductModel.findOne({ id }).lean();
  if (!existing) return fail("Product not found", 404);

  const isAdmin = session.role === "admin" || session.roles.includes("admin");
  if (!isAdmin) {
    const vendorDoc = await VendorModel.findOne({ userId: session.id }).lean();
    if (!vendorDoc || !isVendorApprovedAndActive(vendorDoc as unknown as Record<string, unknown>)) {
      return fail("Approved vendor authorization is required to delete products.", 403);
    }
    const offers = (existing.offers ?? []) as VendorOffer[];
    const owns = existing.vendorId === String(vendorDoc.id) || offers.some((o) => o.vendorId === String(vendorDoc.id));
    if (!owns) {
      return fail("You are not authorized to delete another vendor's product.", 403);
    }
  }

  await ProductModel.deleteOne({ id });
  return ok({ deleted: true });
}
