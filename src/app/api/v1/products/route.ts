import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { fail, ok, requireApprovedVendor, verifySameOrigin } from "@/lib/api-helpers";
import { isCategoryEffectivelyActive, validateCategoryAttributes } from "@/lib/category-helpers";
import { BrandModel, CategoryModel, ProductModel } from "@/models";
import type { CategoryAttribute, MasterProduct, VendorOffer } from "@/types";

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
      { $or: [{ name: regex }, { brandName: regex }, { categoryName: regex }, { subcategoryName: regex }] },
    ];
  }

  if (inStockOnly) {
    filter["offers"] = { $elemMatch: { isActive: true, status: "approved", stock: { $gt: 0 } } };
  }

  let items = (await ProductModel.find(filter, { _id: 0 }).lean()) as unknown as MasterProduct[];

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

  const ctx = await requireApprovedVendor();
  if (ctx instanceof NextResponse) return ctx;

  const body = (await req.json()) as Record<string, unknown>;
  const name = String(body["name"] ?? "").trim();
  if (name.length < 2) return fail("Product name is required", 400);

  const [rawCategories, brand] = await Promise.all([
    CategoryModel.find({}, { _id: 0 }).lean() as unknown as Promise<Array<Record<string, unknown>>>,
    BrandModel.findOne({ id: String(body["brandId"]) }).lean(),
  ]);

  const catById = new Map(rawCategories.map((c) => [String(c["id"]), c]));
  const cat = catById.get(String(body["categoryId"]));
  if (!cat) return fail("Selected category does not exist.", 400);
  if (!isCategoryEffectivelyActive(String(cat["id"]), catById)) {
    return fail("Cannot add products to an inactive category.", 400);
  }

  let subcategoryId: string | undefined;
  let subcategoryName: string | undefined;
  let attributeTarget: Record<string, unknown> = cat;

  const reqSubId = typeof body["subcategoryId"] === "string" ? body["subcategoryId"].trim() : "";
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

  const attrSchema = resolveInheritedAttributes(attributeTarget, catById);
  const attrValidation = validateCategoryAttributes(
    attrSchema,
    body["attributes"] as Record<string, unknown> | undefined,
  );
  if (!attrValidation.valid) {
    return fail(attrValidation.message ?? "Invalid category attributes", 400);
  }

  const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
  const sku = String(body["sku"] ?? "SKU-001");
  const pricePaise = Number(body["pricePaise"] ?? 0);
  const stock = Number(body["stock"] ?? 0);
  const vendorName = String(ctx.vendor["storeName"] ?? "Vendor Store");

  const offer: VendorOffer = {
    id: `offer-${crypto.randomUUID().slice(0, 6)}`,
    productId: id,
    vendorId: ctx.vendorId,
    vendorName,
    vendorSlug: String(ctx.vendor["storeSlug"] ?? vendorName.toLowerCase().replace(/\s+/g, "-")),
    vendorRating: Number(ctx.vendor["ratingAvg"] ?? 0),
    pricePaise,
    discountPercent: Number(body["discountPercent"] ?? 0),
    stock,
    deliveryChargePaise: Number(body["deliveryChargePaise"] ?? 0),
    estimatedDeliveryDays: String(body["estimatedDeliveryDays"] ?? "2–4 days"),
    sku,
    status: "pending",
    isActive: true,
  };

  const specs: Record<string, string> = { SKU: sku };
  for (const attr of attrSchema) {
    const val = attrValidation.normalized[attr.name];
    if (val !== undefined) specs[attr.label] = String(val);
  }

  const created = await ProductModel.create({
    id,
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    description: String(body["description"] ?? ""),
    categoryId: String(cat["id"]),
    categoryName: String(cat["name"]),
    categorySlug: String(cat["slug"]),
    ...(subcategoryId ? { subcategoryId, subcategoryName } : {}),
    brandId: brand?.id ?? String(body["brandId"]),
    brandName: brand?.name ?? "Generic",
    images: Array.isArray(body["images"]) ? body["images"] : [],
    specifications: specs,
    attributes: attrValidation.normalized,
    variants: [{ id: `var-${id}`, sku, label: "Standard", attributes: {}, pricePaise, stock }],
    offers: [offer],
    reviews: [],
    ratingAvg: 0,
    ratingCount: 0,
    soldCount: 0,
    isFeatured: false,
    isTrending: false,
    isSpecialList: false,
    approvalStatus: "pending",
    createdAt: new Date().toISOString(),
  });
  const { _id, ...rest } = created.toObject();
  void _id;
  return ok(rest, 201);
}
