import { demoProducts, type DemoProduct } from "./demo-data";
import type { ProductCardData } from "./cards";

const KEY = "bznesshub_demo_products";

export function getDemoProducts(): DemoProduct[] {
  if (typeof window === "undefined") return [...demoProducts];
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(KEY) ?? "[]") as DemoProduct[];
    return [...demoProducts, ...saved];
  } catch {
    return [...demoProducts];
  }
}

export function getDemoProductCards(products: DemoProduct[] = demoProducts, categorySlug?: string): ProductCardData[] {
  return products
    .filter((product) =>
      product.status === "approved" &&
      product.is_active &&
      (!categorySlug || product.category.slug === categorySlug),
    )
    .map((product) => ({
      id: product.id,
      name: product.name,
      price_paise: product.price_paise,
      discount_percent: product.discount_percent,
      stock: product.stock,
      rating_avg: product.rating_avg,
      rating_count: product.rating_count,
      store_name: product.seller.store_name,
      image: product.images[0]?.url ?? null,
      preview: true,
    }));
}

export function getDemoSubmittedProducts(): DemoProduct[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.sessionStorage.getItem(KEY) ?? "[]") as DemoProduct[];
  } catch {
    return [];
  }
}

export function saveDemoProduct(product: DemoProduct) {
  const saved = getDemoSubmittedProducts();
  const next = saved.some((item) => item.id === product.id)
    ? saved.map((item) => (item.id === product.id ? product : item))
    : [product, ...saved];
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(KEY, JSON.stringify(next));
  }
}

export function updateDemoProduct(id: string, update: Partial<DemoProduct>) {
  const product = getDemoProducts().find((item) => item.id === id);
  if (!product) return false;
  saveDemoProduct({ ...product, ...update, updated_at: new Date().toISOString() });
  return true;
}

export async function encodeDemoProductImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Images must be smaller than 5 MB.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not process this image.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.78),
  );
  if (!blob) throw new Error("Could not process this image.");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Could not read this image."));
    reader.onerror = () => reject(new Error("Could not read this image."));
    reader.readAsDataURL(blob);
  });
}

export function clearDemoProductStore() {
  if (typeof window !== "undefined") window.sessionStorage.removeItem(KEY);
}
