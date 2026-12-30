import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { fail, ok, requireSession, verifySameOrigin } from "@/lib/api-helpers";
import { isCategoryEffectivelyActive, validateCategoryAttributes } from "@/lib/category-helpers";
import {
  calculateProductPricing,
  generateProductSlug,
  generateSkuCandidate,
} from "@/lib/product-pricing";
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
import type {
  CategoryAttribute,
  MasterProduct,
  ProductImageAsset,
  ProductVariant,
  VendorOffer,
} from "@/types";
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

export async function GET(req: Request) {
  await ensureSeeded();
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim().toLowerCase();
  const category = searchParams.get("category")?.trim();
  const subcategory = searchParams.get("subcategory")?.trim();
  const brand = searchParams.get("brand")?.trim();
  const minPrice = searchParams.get("minPrice");
  const maxPrice = searchParams.get("maxPrice");
  const inStockOnly = searchParams.get("inStockOnly") === "true";
  const sort = searchParams.get("sort") ?? "newest";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const limit = Math.max(1, Math.min(100, Number(searchParams.get("limit") ?? "12")));

  const rawCategories = (await CategoryModel.find({}, { _id: 0 }).lean()) as unknown as Array<
    Record<string, unknown>
  >;
  const catById = new Map(rawCategories.map((c) => [String(c["id"]), c]));
  const activeCatIds = rawCategories
    .filter((c) => isCategoryEffectivelyActive(String(c["id"]), catById))
    .map((c) => String(c["id"]));

  const inactiveCatIds = rawCategories
    .filter((c) => !isCategoryEffectivelyActive(String(c["id"]), catById))
    .map((c) => String(c["id"]));

  const filter: Record<string, unknown> = {
    approvalStatus: "approved",
    isEnabled: { $ne: false },
    visibility: { $ne: "hidden" },
    status: { $nin: ["draft", "inactive", "rejected"] },
    categoryId: { $in: activeCatIds },
  };
  if (inactiveCatIds.length > 0) {
    filter["subcategoryId"] = { $nin: inactiveCatIds };
  }

  if (category) {
    const matchedCat = rawCategories.find((c) => c["slug"] === category || c["id"] === category);
    if (!matchedCat || !isCategoryEffectivelyActive(String(matchedCat["id"]), catById)) {
      return ok({ items: [], total: 0, page, limit, totalPages: 1 });
    }
    const matchedId = String(matchedCat["id"]);
    filter["$or"] = [{ categoryId: matchedId }, { subcategoryId: matchedId }];
  }

  if (subcategory) {
    filter["subcategoryId"] = subcategory;
  }

  if (brand) {
    filter["$and"] = [
      ...((filter["$and"] as unknown[]) ?? []),
      { $or: [{ brandId: brand }, { brandName: new RegExp(`^${brand}$`, "i") }] },
    ];
  }

  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter["$and"] = [
      ...((filter["$and"] as unknown[]) ?? []),
      {
        $or: [
          { name: regex },
          { sku: regex },
          { brandName: regex },
          { categoryName: regex },
          { subcategoryName: regex },
          { tags: regex },
        ],
      },
    ];
  }

  if (inStockOnly) {
    filter["offers"] = { $elemMatch: { isActive: true, status: "approved", stock: { $gt: 0 } } };
  }

  let items = (await ProductModel.find(filter, { _id: 0 }).lean()) as unknown as MasterProduct[];

  if (q) {
    items = items.filter((p) => p.visibility !== "catalog");
  } else {
    items = items.filter((p) => p.visibility !== "search");
  }

  if (minPrice) {
    const min = Number(minPrice) * 100;
    items = items.filter((p) => p.offers.length > 0 && Math.min(...p.offers.map((o) => o.pricePaise)) >= min);
  }
  if (maxPrice) {
    const max = Number(maxPrice) * 100;
    items = items.filter((p) => p.offers.length > 0 && Math.min(...p.offers.map((o) => o.pricePaise)) <= max);
  }

  items.sort((a, b) => {
    const aPrice = a.offers.length ? Math.min(...a.offers.map((o) => o.pricePaise)) : 0;
    const bPrice = b.offers.length ? Math.min(...b.offers.map((o) => o.pricePaise)) : 0;
    if (sort === "price_asc") return aPrice - bPrice;
    if (sort === "price_desc") return bPrice - aPrice;
    if (sort === "rating") return b.ratingAvg - a.ratingAvg;
    if (sort === "popular") return b.soldCount - a.soldCount;
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });

  const total = items.length;
  const paged = items.slice((page - 1) * limit, page * limit);
  return ok({
    items: paged,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}

export async function POST(req: Request) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const session = await requireSession();
  if (session instanceof NextResponse) return session;

  const isAdmin = session.role === "admin" || session.roles.includes("admin");
  const rawBody = (await req.json()) as Record<string, unknown>;

  let vendorId = "";
  let vendorName = "Bzness Hub Official";
  let vendorSlug = "bzness-hub-official";
  let vendorRating = 5;

  if (isAdmin) {
    const requestedVendorId = String(rawBody["vendorId"] ?? "").trim();
    if (requestedVendorId) {
      const vDoc = await VendorModel.findOne({ id: requestedVendorId }).lean();
      if (vDoc) {
        vendorId = String(vDoc.id);
        vendorName = String(vDoc.storeName);
        vendorSlug = String(vDoc.storeSlug);
        vendorRating = Number(vDoc.ratingAvg ?? 0);
      }
    }
    if (!vendorId) {
      const fallbackVendor = await VendorModel.findOne({ approvalStatus: "approved" }).lean();
      if (fallbackVendor) {
        vendorId = String(fallbackVendor.id);
        vendorName = String(fallbackVendor.storeName);
        vendorSlug = String(fallbackVendor.storeSlug);
        vendorRating = Number(fallbackVendor.ratingAvg ?? 0);
      } else {
        vendorId = "platform-admin";
      }
    }
  } else {
    const vendorDoc = await VendorModel.findOne({ userId: session.id }).lean();
    if (!vendorDoc || !isVendorApprovedAndActive(vendorDoc as unknown as Record<string, unknown>)) {
      return fail("Approved vendor authorization is required to add products.", 403);
    }
    vendorId = String(vendorDoc.id);
    vendorName = String(vendorDoc.storeName ?? "Vendor Store");
    vendorSlug = String(vendorDoc.storeSlug ?? vendorName.toLowerCase().replace(/\s+/g, "-"));
    vendorRating = Number(vendorDoc.ratingAvg ?? 0);
  }

  const isFullPayload =
    rawBody["sellingPriceRupees"] !== undefined ||
    rawBody["submitAction"] !== undefined ||
    rawBody["mrpRupees"] !== undefined;

  const settings = await getProductSettings();
  const [rawCategories, brand] = await Promise.all([
    CategoryModel.find({}, { _id: 0 }).lean() as unknown as Promise<Array<Record<string, unknown>>>,
    BrandModel.findOne({ id: String(rawBody["brandId"]) }).lean(),
  ]);

  const catById = new Map(rawCategories.map((c) => [String(c["id"]), c]));
  const cat = catById.get(String(rawBody["categoryId"]));
  if (!cat) return fail("Selected category does not exist.", 400);
  if (!isCategoryEffectivelyActive(String(cat["id"]), catById)) {
    return fail("Cannot add products to an inactive category.", 400);
  }

  let subcategoryId: string | undefined;
  let subcategoryName: string | undefined;
  let attributeTarget: Record<string, unknown> = cat;

  const reqSubId = typeof rawBody["subcategoryId"] === "string" ? rawBody["subcategoryId"].trim() : "";
  if (reqSubId) {
    const subDoc = catById.get(reqSubId);
    if (subDoc) {
      if (!isCategoryEffectivelyActive(String(subDoc["id"]), catById)) {
        return fail("Cannot add products to an inactive subcategory.", 400);
      }
      subcategoryId = String(subDoc["id"]);
      subcategoryName = String(subDoc["name"]);
      attributeTarget = subDoc;
    } else {
      const legacySubs = Array.isArray(cat["subcategories"])
        ? (cat["subcategories"] as Array<{ id: string; name: string }>)
        : [];
      const legacySub = legacySubs.find((s) => s.id === reqSubId);
      if (legacySub) {
        subcategoryId = legacySub.id;
        subcategoryName = legacySub.name;
      }
    }
  }

  const parsed = isFullPayload ? fullProductSchema.safeParse(rawBody) : null;
  if (parsed && !parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid product data", 400);
  }

  const submitAction = parsed?.data.submitAction ?? "submit";
  const name = parsed ? parsed.data.name : String(rawBody["name"] ?? "").trim();
  if (name.length < 2) return fail("Product name is required", 400);

  // Validate dynamic attributes (skip strict required check for drafts)
  const attrSchema = resolveInheritedAttributes(attributeTarget, catById);
  const attrValidation = validateCategoryAttributes(
    submitAction === "draft" ? attrSchema.map((a) => ({ ...a, required: false })) : attrSchema,
    (parsed?.data.attributes ?? rawBody["attributes"]) as Record<string, unknown> | undefined,
  );
  if (!attrValidation.valid) {
    return fail(attrValidation.message ?? "Invalid category attributes", 400);
  }

  // Authoritative pricing, tax & commission calculation (server-side)
  const sellingPricePaise = parsed
    ? Math.round(parsed.data.sellingPriceRupees * 100)
    : Number(rawBody["pricePaise"] ?? 0);
  const mrpPaise = parsed
    ? Math.round((parsed.data.mrpRupees || parsed.data.sellingPriceRupees) * 100)
    : sellingPricePaise;
  const taxClassCode = parsed?.data.taxClass ?? "GST_18";
  const taxClass =
    settings.taxClasses.find((t) => t.code === taxClassCode) ??
    settings.taxClasses[0] ?? { code: "GST_18", label: "GST 18%", gstPercent: 18 };

  const calc = calculateProductPricing({
    mrpPaise,
    sellingPricePaise,
    gstPercent: taxClass.gstPercent,
    taxMode: settings.taxMode,
    commissionPercent: settings.defaultCommissionPercent,
    tcsPercent: settings.tcsPercent,
    tdsPercent: settings.tdsPercent,
  });

  // SKU & slug uniqueness
  const requestedSku = (parsed?.data.sku || String(rawBody["sku"] ?? "")).trim().toUpperCase();
  const sku = requestedSku || generateSkuCandidate(name, String(cat["slug"]));
  const existingSku = await ProductModel.findOne(
    { $or: [{ sku }, { "variants.sku": sku }] },
    { id: 1 },
  ).lean();
  if (existingSku) {
    return fail(`SKU "${sku}" is already in use. Please choose a unique SKU.`, 409);
  }

  const baseSlug = generateProductSlug(parsed?.data.slug || name) || `product-${Date.now()}`;
  const slugExists = await ProductModel.findOne({ slug: baseSlug }, { id: 1 }).lean();
  const slug = slugExists ? `${baseSlug}-${crypto.randomUUID().slice(0, 4)}` : baseSlug;

  // Validate variant SKU uniqueness
  const rawVariants = parsed?.data.variants ?? [];
  const variantSkuSet = new Set<string>([sku]);
  const variants: ProductVariant[] = [];
  for (const v of rawVariants) {
    const vSku = v.sku.trim().toUpperCase();
    if (variantSkuSet.has(vSku)) {
      return fail(`Duplicate variant SKU "${vSku}". Every SKU must be unique.`, 400);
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

  // Media assets
  const imageAssets: ProductImageAsset[] = parsed?.data.imageAssets ?? [];
  const featuredImage = parsed?.data.featuredImage ?? null;
  if (submitAction === "submit" && isFullPayload && !featuredImage?.url && imageAssets.length === 0) {
    return fail("Please upload a Featured Image before submitting for approval.", 400);
  }
  const allImageUrls: string[] = [];
  if (featuredImage?.url) allImageUrls.push(featuredImage.url);
  for (const asset of imageAssets) {
    if (asset.url && !allImageUrls.includes(asset.url)) allImageUrls.push(asset.url);
  }
  if (allImageUrls.length === 0 && Array.isArray(rawBody["images"])) {
    for (const u of rawBody["images"] as string[]) {
      if (u && !allImageUrls.includes(u)) allImageUrls.push(u);
    }
  }

  const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
  const stock = parsed ? parsed.data.quantity : Number(rawBody["stock"] ?? 0);
  const isDraft = submitAction === "draft";
  const nextStatus = isDraft
    ? "draft"
    : isAdmin || settings.autoApproveProducts
      ? "approved"
      : "pending";
  const nextApprovalStatus = nextStatus === "approved" ? "approved" : "pending";

  const returnPolicy =
    settings.returnPolicies.find((r) => r.code === (parsed?.data.returnPolicyCode ?? "RETURN_7D")) ??
    settings.returnPolicies[0];

  const shortHtml = sanitizeRichHtml(parsed?.data.shortDescription ?? "");
  const fullHtml = sanitizeRichHtml(
    parsed?.data.fullDescription ?? String(rawBody["description"] ?? ""),
  );

  const offer: VendorOffer = {
    id: `offer-${crypto.randomUUID().slice(0, 6)}`,
    productId: id,
    vendorId,
    vendorName,
    vendorSlug,
    vendorRating,
    pricePaise: calc.sellingPricePaise,
    discountPercent: calc.discountPercent,
    stock,
    deliveryChargePaise: parsed
      ? Math.round(parsed.data.deliveryChargeRupees * 100)
      : Number(rawBody["deliveryChargePaise"] ?? 0),
    estimatedDeliveryDays: parsed?.data.estimatedDeliveryDays ?? String(rawBody["estimatedDeliveryDays"] ?? "2–4 days"),
    sku,
    status: nextApprovalStatus,
    isActive: parsed ? parsed.data.isEnabled && !isDraft : true,
  };

  const specs: Record<string, string> = { SKU: sku };
  if (parsed?.data.hsnCode) specs["HSN Code"] = parsed.data.hsnCode;
  for (const attr of attrSchema) {
    const val = attrValidation.normalized[attr.name];
    if (val !== undefined) specs[attr.label] = Array.isArray(val) ? val.join(", ") : String(val);
  }

  const now = new Date().toISOString();
  const created = await ProductModel.create({
    id,
    name,
    slug,
    sku,
    vendorId,
    isEnabled: parsed ? parsed.data.isEnabled : true,
    attributeSetId: parsed?.data.attributeSetId ?? "",
    shortDescription: shortHtml,
    fullDescription: fullHtml,
    description: stripHtmlToText(fullHtml || shortHtml),
    categoryId: String(cat["id"]),
    categoryName: String(cat["name"]),
    categorySlug: String(cat["slug"]),
    ...(subcategoryId ? { subcategoryId, subcategoryName } : {}),
    brandId: brand?.id ?? String(rawBody["brandId"] ?? "generic"),
    brandName: brand?.name ?? "Generic",
    images: allImageUrls,
    featuredImage: featuredImage ?? (allImageUrls[0] ? { url: allImageUrls[0], publicId: "" } : null),
    imageAssets,
    video: parsed?.data.video?.url ? parsed.data.video : null,
    specifications: specs,
    attributes: attrValidation.normalized,
    pricing: {
      mrpPaise: calc.mrpPaise,
      sellingPricePaise: calc.sellingPricePaise,
      discountPaise: calc.discountPaise,
      discountPercent: calc.discountPercent,
      finalPricePaise: calc.finalPricePaise,
      taxMode: calc.taxMode,
    },
    tax: {
      taxClass: taxClass.code,
      gstPercent: taxClass.gstPercent,
      taxableValuePaise: calc.taxableValuePaise,
      gstAmountPaise: calc.gstAmountPaise,
      tcsPercent: calc.tcsPercent,
      tcsAmountPaise: calc.tcsAmountPaise,
      tdsPercent: calc.tdsPercent,
      tdsAmountPaise: calc.tdsAmountPaise,
      hsnCode: parsed?.data.hsnCode ?? "",
    },
    commission: {
      ratePercent: calc.commissionPercent,
      amountPaise: calc.commissionAmountPaise,
      vendorSettlementPaise: calc.vendorSettlementPaise,
    },
    inventory: {
      quantity: stock,
      stockStatus: parsed?.data.stockStatus ?? (stock > 0 ? "in_stock" : "out_of_stock"),
      lowStockThreshold: parsed?.data.lowStockThreshold ?? 5,
      weightGrams: parsed?.data.weightGrams ?? 250,
      purchaseLimitPerCustomer: parsed?.data.purchaseLimitPerCustomer ?? 10,
      warehouse: parsed?.data.warehouse ?? "Primary Warehouse",
    },
    visibility: parsed?.data.visibility ?? "both",
    countryOfManufacture: parsed?.data.countryOfManufacture ?? "India",
    returnPolicy: returnPolicy ?? null,
    refundEligible: parsed?.data.refundEligible ?? returnPolicy?.refundEligible ?? true,
    regardingPrizeMoney: parsed?.data.regardingPrizeMoney ?? false,
    relatedProductIds: (parsed?.data.relatedProductIds ?? []).filter((rid) => rid !== id).slice(0, 10),
    upSellProductIds: (parsed?.data.upSellProductIds ?? []).filter((rid) => rid !== id).slice(0, 10),
    crossSellProductIds: (parsed?.data.crossSellProductIds ?? []).filter((rid) => rid !== id).slice(0, 10),
    seo: {
      metaTitle: (parsed?.data.seo?.metaTitle || name).slice(0, 60),
      metaKeywords: (parsed?.data.seo?.metaKeywords || "").slice(0, 250),
      metaDescription: (parsed?.data.seo?.metaDescription || stripHtmlToText(shortHtml || fullHtml)).slice(0, 150),
      canonicalUrl: parsed?.data.seo?.canonicalUrl || `/product/${slug}`,
    },
    remarks: parsed?.data.remarks ?? "",
    tags: parsed?.data.tags ?? [],
    variants: variants.length
      ? variants
      : [{ id: `var-${id}`, sku, label: "Standard", attributes: {}, mrpPaise, pricePaise: calc.sellingPricePaise, stock, isActive: true }],
    offers: [offer],
    reviews: [],
    ratingAvg: 0,
    ratingCount: 0,
    soldCount: 0,
    isFeatured: false,
    isTrending: false,
    isSpecialList: false,
    status: nextStatus,
    approvalStatus: nextApprovalStatus,
    rejectionReason: null,
    createdAt: now,
    updatedAt: now,
  });

  await ProductApprovalHistoryModel.create({
    id: `pah-${crypto.randomUUID().slice(0, 8)}`,
    productId: id,
    action: isDraft ? "draft_saved" : nextStatus === "approved" ? "approved" : "submitted",
    previousStatus: "",
    nextStatus,
    reason: null,
    actorUserId: session.id,
    actorRole: session.role,
    createdAt: now,
  });

  const { _id, ...rest } = created.toObject();
  void _id;
  return ok(rest, 201);
}
