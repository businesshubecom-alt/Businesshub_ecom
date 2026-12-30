import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { fail, ok, requireSession, verifySameOrigin } from "@/lib/api-helpers";
import { isCategoryEffectivelyActive, validateCategoryAttributes } from "@/lib/category-helpers";
import { isVendorApprovedAndActive } from "@/lib/vendor-auth";
import { BrandModel, CategoryModel, ProductModel, VendorModel } from "@/models";
import type { CategoryAttribute, VendorOffer } from "@/types";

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
    if (!offers.some((o) => o.vendorId === authVendorId)) {
      return fail("You are not authorized to edit another vendor's product.", 403);
    }
  }

  const body = (await req.json()) as Record<string, unknown>;
  const rawCategories = (await CategoryModel.find({}, { _id: 0 }).lean()) as unknown as Array<
    Record<string, unknown>
  >;
  const catById = new Map(rawCategories.map((c) => [String(c["id"]), c]));

  const nextCategoryId = body["categoryId"] ? String(body["categoryId"]) : String(existing.categoryId);
  const cat = catById.get(nextCategoryId);
  if (body["categoryId"]) {
    if (!cat) return fail("Selected category does not exist.", 400);
    if (!isCategoryEffectivelyActive(String(cat["id"]), catById)) {
      return fail("Cannot assign product to an inactive category.", 400);
    }
    existing.categoryId = String(cat["id"]);
    existing.categoryName = String(cat["name"]);
    existing.categorySlug = String(cat["slug"]);
  }

  let attributeTarget: Record<string, unknown> | undefined = cat;
  if (body["subcategoryId"] !== undefined) {
    const reqSubId = String(body["subcategoryId"] ?? "").trim();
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
      } else if (cat) {
        const legacySubs = Array.isArray(cat["subcategories"])
          ? (cat["subcategories"] as Array<{ id: string; name: string }>)
          : [];
        const legacySub = legacySubs.find((s) => s.id === reqSubId);
        if (legacySub) {
          existing.subcategoryId = legacySub.id;
          existing.subcategoryName = legacySub.name;
        }
      }
    }
  }

  if (body["attributes"] !== undefined && attributeTarget) {
    const attrSchema = resolveInheritedAttributes(attributeTarget, catById);
    const attrValidation = validateCategoryAttributes(
      attrSchema,
      body["attributes"] as Record<string, unknown>,
    );
    if (!attrValidation.valid) {
      return fail(attrValidation.message ?? "Invalid category attributes", 400);
    }
    const specs: Record<string, string> = {
      ...(typeof existing.specifications === "object" && existing.specifications
        ? (existing.specifications as Record<string, string>)
        : {}),
      SKU: String(body["sku"] ?? "SKU"),
    };
    for (const attr of attrSchema) {
      const val = attrValidation.normalized[attr.name];
      if (val !== undefined) specs[attr.label] = String(val);
    }
    existing.attributes = attrValidation.normalized;
    existing.specifications = specs;
  }

  const brand = body["brandId"] ? await BrandModel.findOne({ id: String(body["brandId"]) }).lean() : null;
  if (brand) {
    existing.brandId = brand.id;
    existing.brandName = brand.name;
  }

  const offers = (existing.offers ?? []) as VendorOffer[];
  const vendorId = isAdmin ? String(body["vendorId"] ?? offers[0]?.vendorId ?? "") : authVendorId;
  const existingOffer = offers.find((o) => o.vendorId === vendorId);
  const newOffer: VendorOffer = {
    id: existingOffer?.id ?? `offer-${crypto.randomUUID().slice(0, 6)}`,
    productId: id,
    vendorId,
    vendorName: isAdmin ? String(body["vendorName"] ?? existingOffer?.vendorName ?? "Vendor") : authVendorName,
    vendorSlug: isAdmin
      ? String(body["vendorName"] ?? "vendor").toLowerCase().replace(/\s+/g, "-")
      : authVendorSlug,
    vendorRating: existingOffer?.vendorRating ?? authVendorRating,
    pricePaise: Number(body["pricePaise"] ?? existingOffer?.pricePaise ?? 0),
    discountPercent: Number(body["discountPercent"] ?? existingOffer?.discountPercent ?? 0),
    stock: Number(body["stock"] ?? existingOffer?.stock ?? 0),
    deliveryChargePaise: Number(body["deliveryChargePaise"] ?? existingOffer?.deliveryChargePaise ?? 0),
    estimatedDeliveryDays: String(body["estimatedDeliveryDays"] ?? existingOffer?.estimatedDeliveryDays ?? "2–4 days"),
    sku: String(body["sku"] ?? existingOffer?.sku ?? "SKU"),
    status: existingOffer?.status ?? "pending",
    isActive: true,
  };

  existing.name = String(body["name"] ?? existing.name);
  existing.description = String(body["description"] ?? existing.description);
  if (Array.isArray(body["images"]) && body["images"].length) {
    existing.images = body["images"] as string[];
  }
  existing.offers = existingOffer
    ? offers.map((o) => (o.vendorId === vendorId ? newOffer : o))
    : [...offers, newOffer];
  await existing.save();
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
    if (!offers.some((o) => o.vendorId === String(vendorDoc.id))) {
      return fail("You are not authorized to delete another vendor's product.", 403);
    }
  }

  await ProductModel.deleteOne({ id });
  return ok({ deleted: true });
}
