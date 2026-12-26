export const CARD_COLUMNS =
  "id,name,price_paise,discount_percent,stock,rating_avg,rating_count,sold_count,created_at,category_id,seller:seller_profiles(store_name),images:product_images(url,sort_order)" as const;

export type CardRow = {
  id: string;
  name: string;
  price_paise: number;
  discount_percent: number;
  stock: number;
  rating_avg: number;
  rating_count: number;
  seller: { store_name: string } | null;
  images: { url: string; sort_order: number }[];
};

export type ProductCardData = {
  id: string;
  name: string;
  price_paise: number;
  discount_percent: number;
  stock: number;
  rating_avg: number;
  rating_count: number;
  store_name: string;
  image: string | null;
  preview?: boolean;
};

export function toCard(r: CardRow): ProductCardData {
  const first = [...r.images].sort((a, b) => a.sort_order - b.sort_order)[0];
  return {
    id: r.id,
    name: r.name,
    price_paise: r.price_paise,
    discount_percent: r.discount_percent,
    stock: r.stock,
    rating_avg: Number(r.rating_avg),
    rating_count: r.rating_count,
    store_name: r.seller?.store_name ?? "",
    image: first?.url ?? null,
  };
}
