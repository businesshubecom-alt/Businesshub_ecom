import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { connectToDatabase } from "@/lib/mongodb";
import { generateProductSlug, generateSkuCandidate } from "@/lib/product-pricing";
import { CategoryModel, ProductModel } from "@/models";

export async function GET(req: Request) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;

  await connectToDatabase();
  const { searchParams } = new URL(req.url);
  const name = searchParams.get("name")?.trim() || "Product";
  const categoryId = searchParams.get("categoryId")?.trim() || "";

  let categorySlug = "GEN";
  if (categoryId) {
    const cat = await CategoryModel.findOne({ id: categoryId }, { slug: 1 }).lean();
    if (cat?.slug) categorySlug = String(cat.slug);
  }

  let sku = generateSkuCandidate(name, categorySlug);
  for (let i = 0; i < 6; i++) {
    const exists = await ProductModel.findOne(
      { $or: [{ sku }, { "variants.sku": sku }] },
      { id: 1 },
    ).lean();
    if (!exists) break;
    sku = generateSkuCandidate(name, categorySlug);
  }

  const baseSlug = generateProductSlug(name) || `product-${Date.now()}`;
  let slug = baseSlug;
  for (let i = 1; i <= 10; i++) {
    const exists = await ProductModel.findOne({ slug }, { id: 1 }).lean();
    if (!exists) break;
    slug = `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`;
  }

  return ok({ sku, slug });
}
