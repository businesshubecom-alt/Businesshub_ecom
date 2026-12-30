import { NextResponse } from "next/server";
import { ok, requireApprovedVendor } from "@/lib/api-helpers";
import { ProductModel } from "@/models";
import type { MasterProduct } from "@/types";

export async function GET(req: Request) {
  const ctx = await requireApprovedVendor();
  if (ctx instanceof NextResponse) return ctx;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim().toLowerCase() ?? "";
  const categoryId = searchParams.get("categoryId")?.trim() ?? "";
  const subcategoryId = searchParams.get("subcategoryId")?.trim() ?? "";
  const status = searchParams.get("status")?.trim() ?? "";
  const stockStatus = searchParams.get("stockStatus")?.trim() ?? "";
  const sort = searchParams.get("sort")?.trim() ?? "newest";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const limit = Math.max(1, Math.min(100, Number(searchParams.get("limit") ?? "20")));

  const filter: Record<string, unknown> = {
    $or: [{ vendorId: ctx.vendorId }, { "offers.vendorId": ctx.vendorId }],
  };
  if (categoryId) filter["categoryId"] = categoryId;
  if (subcategoryId) filter["subcategoryId"] = subcategoryId;

  let items = (await ProductModel.find(filter, { _id: 0 }).lean()) as unknown as MasterProduct[];

  if (status && status !== "all") {
    items = items.filter((p) => {
      const effectiveStatus = p.status ?? p.approvalStatus;
      if (status === "pending_or_rejected") {
        return effectiveStatus === "pending" || effectiveStatus === "rejected";
      }
      return effectiveStatus === status;
    });
  }

  if (stockStatus && stockStatus !== "all") {
    items = items.filter((p) => {
      const offer = p.offers.find((o) => o.vendorId === ctx.vendorId) ?? p.offers[0];
      const qty = p.inventory?.quantity ?? offer?.stock ?? 0;
      const threshold = p.inventory?.lowStockThreshold ?? 5;
      if (stockStatus === "out_of_stock") return qty <= 0;
      if (stockStatus === "low_stock") return qty > 0 && qty <= threshold;
      if (stockStatus === "preorder") return p.inventory?.stockStatus === "preorder";
      return qty > 0;
    });
  }

  if (q) {
    items = items.filter((p) => {
      const offer = p.offers.find((o) => o.vendorId === ctx.vendorId) ?? p.offers[0];
      return (
        p.name.toLowerCase().includes(q) ||
        (p.sku?.toLowerCase().includes(q) ?? false) ||
        (offer?.sku?.toLowerCase().includes(q) ?? false) ||
        p.categoryName.toLowerCase().includes(q) ||
        (p.subcategoryName?.toLowerCase().includes(q) ?? false)
      );
    });
  }

  items.sort((a, b) => {
    const aPrice = a.pricing?.sellingPricePaise ?? a.offers[0]?.pricePaise ?? 0;
    const bPrice = b.pricing?.sellingPricePaise ?? b.offers[0]?.pricePaise ?? 0;
    if (sort === "name_asc") return a.name.localeCompare(b.name);
    if (sort === "price_asc") return aPrice - bPrice;
    if (sort === "price_desc") return bPrice - aPrice;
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
