import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { fail, ok, requireSession } from "@/lib/api-helpers";
import { BrandModel, CategoryModel, ProductModel } from "@/models";
import type { VendorOffer } from "@/types";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const { id } = await params;
  const doc = await ProductModel.findOne({ id }, { _id: 0 }).lean();
  if (!doc) return fail("Product not found", 404);
  return ok(doc);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const { id } = await params;
  const body = (await req.json()) as Record<string, unknown>;
  const existing = await ProductModel.findOne({ id });
  if (!existing) return fail("Product not found", 404);

  const cat = body["categoryId"] ? await CategoryModel.findOne({ id: String(body["categoryId"]) }).lean() : null;
  const brand = body["brandId"] ? await BrandModel.findOne({ id: String(body["brandId"]) }).lean() : null;

  const vendorId = String(body["vendorId"] ?? "");
  const offers = (existing.offers ?? []) as VendorOffer[];
  const existingOffer = offers.find((o) => o.vendorId === vendorId);
  const newOffer: VendorOffer = {
    id: existingOffer?.id ?? `offer-${crypto.randomUUID().slice(0, 6)}`,
    productId: id,
    vendorId,
    vendorName: String(body["vendorName"] ?? existingOffer?.vendorName ?? "Vendor"),
    vendorSlug: String(body["vendorName"] ?? "vendor").toLowerCase().replace(/\s+/g, "-"),
    vendorRating: existingOffer?.vendorRating ?? 4.8,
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
  if (cat) {
    existing.categoryId = cat.id;
    existing.categoryName = cat.name;
    existing.categorySlug = cat.slug;
  }
  if (brand) {
    existing.brandId = brand.id;
    existing.brandName = brand.name;
  }
  if (Array.isArray(body["images"]) && body["images"].length) {
    existing.images = body["images"] as string[];
  }
  existing.offers = existingOffer
    ? offers.map((o) => (o.vendorId === vendorId ? newOffer : o))
    : [...offers, newOffer];
  await existing.save();
  const { _id, ...rest } = existing.toObject();
  return ok(rest);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const { id } = await params;
  await ProductModel.deleteOne({ id });
  return ok({ deleted: true });
}
