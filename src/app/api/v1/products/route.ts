import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { fail, ok, requireApprovedVendor, verifySameOrigin } from "@/lib/api-helpers";
import { BrandModel, CategoryModel, ProductModel } from "@/models";
import type { MasterProduct, VendorOffer } from "@/types";

export async function GET(req: Request) {
  await ensureSeeded();
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim().toLowerCase();
  const category = searchParams.get("category");
  const subcategory = searchParams.get("subcategory");
  const brand = searchParams.get("brand");
  const minPrice = searchParams.get("minPrice");
  const maxPrice = searchParams.get("maxPrice");
  const inStockOnly = searchParams.get("inStockOnly") === "true";
  const sort = searchParams.get("sort") ?? "newest";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const limit = Math.max(1, Number(searchParams.get("limit") ?? "12"));

  let items = (await ProductModel.find({ approvalStatus: "approved" }, { _id: 0 }).lean()) as unknown as MasterProduct[];

  if (category) items = items.filter((p) => p.categorySlug === category);
  if (subcategory) {
    items = items.filter(
      (p) => p.subcategoryId === subcategory || p.subcategoryName?.toLowerCase() === subcategory.toLowerCase(),
    );
  }
  if (brand) {
    items = items.filter((p) => p.brandId === brand || p.brandName.toLowerCase() === brand.toLowerCase());
  }
  if (q) {
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q),
    );
  }
  if (inStockOnly) {
    items = items.filter((p) => p.offers.some((o) => o.isActive && o.status === "approved" && o.stock > 0));
  }
  if (minPrice) {
    const min = Number(minPrice) * 100;
    items = items.filter((p) => Math.min(...p.offers.map((o) => o.pricePaise)) >= min);
  }
  if (maxPrice) {
    const max = Number(maxPrice) * 100;
    items = items.filter((p) => Math.min(...p.offers.map((o) => o.pricePaise)) <= max);
  }

  items.sort((a, b) => {
    const aPrice = Math.min(...a.offers.map((o) => o.pricePaise));
    const bPrice = Math.min(...b.offers.map((o) => o.pricePaise));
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

  const cat = await CategoryModel.findOne({ id: String(body["categoryId"]) }).lean();
  const brand = await BrandModel.findOne({ id: String(body["brandId"]) }).lean();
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

  const created = await ProductModel.create({
    id,
    name: String(body["name"] ?? ""),
    slug: String(body["name"] ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    description: String(body["description"] ?? ""),
    categoryId: cat?.id ?? String(body["categoryId"]),
    categoryName: cat?.name ?? "General",
    categorySlug: cat?.slug ?? "general",
    brandId: brand?.id ?? String(body["brandId"]),
    brandName: brand?.name ?? "Generic",
    images: Array.isArray(body["images"]) ? body["images"] : [],
    specifications: { SKU: sku },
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
  return ok(rest, 201);
}
