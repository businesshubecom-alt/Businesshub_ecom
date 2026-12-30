import { NextResponse } from "next/server";
import { ok, requireApprovedVendor } from "@/lib/api-helpers";
import { ProductModel } from "@/models";
import type { MasterProduct, ProductReview } from "@/types";

export interface VendorReviewRow extends ProductReview {
  productName: string;
  productImage: string;
  productSku: string;
}

export async function GET(req: Request) {
  const ctx = await requireApprovedVendor();
  if (ctx instanceof NextResponse) return ctx;

  const { searchParams } = new URL(req.url);
  const statusFilter = searchParams.get("status")?.trim() ?? "all";
  const ratingFilter = Number(searchParams.get("rating") ?? "0");
  const q = searchParams.get("q")?.trim().toLowerCase() ?? "";

  const products = (await ProductModel.find(
    { $or: [{ vendorId: ctx.vendorId }, { "offers.vendorId": ctx.vendorId }] },
    { _id: 0, id: 1, name: 1, sku: 1, images: 1, offers: 1, reviews: 1 },
  ).lean()) as unknown as MasterProduct[];

  let rows: VendorReviewRow[] = [];
  for (const p of products) {
    const sku = p.sku ?? p.offers[0]?.sku ?? "";
    const img = p.images?.[0] ?? "";
    for (const r of p.reviews ?? []) {
      const reviewStatus = r.status ?? "approved";
      rows.push({
        ...r,
        status: reviewStatus,
        productName: p.name,
        productImage: img,
        productSku: sku,
      });
    }
  }

  if (statusFilter !== "all") {
    rows = rows.filter((r) => r.status === statusFilter);
  }
  if (ratingFilter > 0) {
    rows = rows.filter((r) => r.rating === ratingFilter);
  }
  if (q) {
    rows = rows.filter(
      (r) =>
        r.productName.toLowerCase().includes(q) ||
        r.reviewerName.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q),
    );
  }

  rows.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return ok(rows);
}
