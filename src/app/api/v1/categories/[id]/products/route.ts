import { ensureSeeded } from "@/lib/seed";
import { fail, ok } from "@/lib/api-helpers";
import { isCategoryEffectivelyActive } from "@/lib/category-helpers";
import { CategoryModel, ProductModel } from "@/models";
import type { MasterProduct } from "@/types";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const subcategory = searchParams.get("subcategory")?.trim() || null;
  const sort = searchParams.get("sort") ?? "newest";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const limit = Math.max(1, Number(searchParams.get("limit") ?? "12"));

  const rawCategories = (await CategoryModel.find({}, { _id: 0 }).lean()) as unknown as Array<
    Record<string, unknown>
  >;
  const byId = new Map(rawCategories.map((c) => [String(c["id"]), c]));
  const target = rawCategories.find((c) => c["id"] === id || c["slug"] === id);
  if (!target) return fail("Category not found", 404);

  if (!isCategoryEffectivelyActive(String(target["id"]), byId)) {
    return ok({ items: [], total: 0, page, limit, totalPages: 1 });
  }

  const targetId = String(target["id"]);
  const filter: Record<string, unknown> = {
    approvalStatus: "approved",
    $or: [{ categoryId: targetId }, { subcategoryId: targetId }],
  };
  let items = (await ProductModel.find(filter, { _id: 0 }).lean()) as unknown as MasterProduct[];

  if (subcategory) {
    items = items.filter(
      (p) =>
        p.subcategoryId === subcategory ||
        p.subcategoryName?.toLowerCase() === subcategory.toLowerCase(),
    );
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

