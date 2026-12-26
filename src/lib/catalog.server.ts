import { toCard, type ProductCardData } from "./cards";
import { demoProducts, type DemoProduct } from "./demo-data";
import { LOCAL_CATEGORIES } from "./local-store";

export { CARD_COLUMNS, toCard, type CardRow, type ProductCardData } from "./cards";

function activeCatalog(): DemoProduct[] {
  return demoProducts.filter((p) => p.status === "approved" && p.is_active);
}

function toProductCard(p: DemoProduct): ProductCardData {
  return toCard({
    id: p.id,
    name: p.name,
    price_paise: p.price_paise,
    discount_percent: p.discount_percent,
    stock: p.stock,
    rating_avg: p.rating_avg,
    rating_count: p.rating_count,
    seller: p.seller,
    images: p.images,
  });
}

export async function getCategoriesData() {
  return LOCAL_CATEGORIES;
}

export async function getHomeData() {
  const live = activeCatalog();
  const byDesc = (pick: (p: DemoProduct) => number) =>
    [...live].sort((a, b) => pick(b) - pick(a)).slice(0, 8).map(toProductCard);
  return {
    categories: LOCAL_CATEGORIES,
    trending: byDesc((p) => p.sold_count),
    latest: byDesc((p) => Date.parse(p.created_at)),
    best: byDesc((p) => p.rating_avg),
  };
}

export type ListProductsParams = {
  q?: string | undefined;
  category?: string | undefined;
  min?: number | undefined;
  max?: number | undefined;
  sort?: string | undefined;
};

export async function listProductsData(data: ListProductsParams) {
  let category: { id: string; name: string; slug: string } | null = null;
  if (data.category) {
    category = LOCAL_CATEGORIES.find((c) => c.slug === data.category) ?? null;
    if (!category) return { products: [], category: null, missingCategory: true };
  }
  let rows = activeCatalog();
  if (category) rows = rows.filter((p) => p.category.slug === category.slug);
  const q = data.q?.trim().toLowerCase();
  if (q) rows = rows.filter((p) => p.name.toLowerCase().includes(q));
  if (data.min !== undefined) rows = rows.filter((p) => p.price_paise >= Math.round(data.min! * 100));
  if (data.max !== undefined) rows = rows.filter((p) => p.price_paise <= Math.round(data.max! * 100));
  const sort = data.sort ?? "newest";
  rows = [...rows].sort((a, b) => {
    if (sort === "price_asc") return a.price_paise - b.price_paise;
    if (sort === "price_desc") return b.price_paise - a.price_paise;
    if (sort === "rating") return b.rating_avg - a.rating_avg;
    if (sort === "popular") return b.sold_count - a.sold_count;
    return Date.parse(b.created_at) - Date.parse(a.created_at);
  });
  return { products: rows.slice(0, 60).map(toProductCard), category, missingCategory: false };
}

export async function getProductData(id: string) {
  const row = activeCatalog().find((p) => p.id === id);
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price_paise: row.price_paise,
    discount_percent: row.discount_percent,
    stock: row.stock,
    rating_avg: Number(row.rating_avg),
    rating_count: row.rating_count,
    specifications: Object.entries(row.specifications ?? {}).map(([k, v]) => ({ k, v: String(v) })),
    category: { name: row.category.name, slug: row.category.slug },
    store_name: row.seller.store_name,
    store_description: "Trusted independent seller on Bznesshub.",
    images: [...row.images].sort((a, b) => a.sort_order - b.sort_order).map((i) => i.url),
    reviews: [
      {
        id: "demo-review-1",
        reviewer_name: "Verified Customer",
        rating: 5,
        comment: "Great quality and fast delivery.",
        created_at: "2026-12-09T12:00:00Z",
      },
    ],
  };
}
