"use client";

import Link from "next/link";
import { Heart, Package, ShoppingCart } from "lucide-react";
import type { ProductCardData } from "@/lib/cards";
import { inr, salePrice } from "@/lib/format";
import { useAddToCart, useToggleWishlist, useWishlistIds } from "@/lib/shop";
import { getDemoRole } from "@/lib/demo-session";
import { useMe } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Stars } from "./bits";

export function ProductCard({ product: p }: { product: ProductCardData }) {
  const add = useAddToCart();
  const toggle = useToggleWishlist();
  const { data: me } = useMe();
  const { data: wished } = useWishlistIds();
  const isWished = wished?.includes(p.id) ?? false;
  const previewOnly = Boolean(p.preview && me && !getDemoRole());
  const price = salePrice(p.price_paise, p.discount_percent);
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-card transition duration-200 hover:-translate-y-1 hover:shadow-lg">
      <Link href={`/product/${p.id}`} className="relative block aspect-square overflow-hidden bg-muted">
        {p.image ? (
          <img
            src={p.image}
            alt={p.name}
            loading="lazy"
            className="size-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <span className="flex size-full items-center justify-center text-muted-foreground">
            <Package className="size-10" />
          </span>
        )}
        {p.discount_percent > 0 ? (
          <span className="absolute top-2 left-2 rounded-md bg-destructive px-2 py-0.5 text-xs font-bold text-destructive-foreground">
            {p.discount_percent}% off
          </span>
        ) : null}
        {p.preview ? (
          <span className="absolute bottom-2 left-2 rounded-md bg-background/90 px-2 py-1 text-[10px] font-semibold text-foreground">
            Preview
          </span>
        ) : null}
      </Link>
      <button
        onClick={() => toggle.mutate(p.id)}
        aria-label={isWished ? `Remove ${p.name} from wishlist` : `Add ${p.name} to wishlist`}
        aria-pressed={isWished}
        disabled={previewOnly}
        className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full bg-background/90 shadow-sm hover:bg-background"
      >
        <Heart className={cn("size-4", isWished ? "fill-destructive text-destructive" : "text-foreground")} />
      </button>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <Link href={`/product/${p.id}`} className="line-clamp-2 text-sm font-semibold hover:text-info">
          {p.name}
        </Link>
        <Stars value={p.rating_avg} count={p.rating_count} />
        <p className="truncate text-xs text-muted-foreground">Sold by {p.store_name || "Marketplace seller"}</p>
        <p className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-1">
          <span className="text-lg font-bold">{inr(price)}</span>
          {p.discount_percent > 0 ? (
            <span className="text-xs text-muted-foreground line-through">{inr(p.price_paise)}</span>
          ) : null}
        </p>
        <Button size="sm" disabled={p.stock < 1 || add.isPending || previewOnly} onClick={() => add.mutate(p.id)} className="mt-1 w-full">
          <ShoppingCart /> {previewOnly ? "Preview only" : p.stock < 1 ? "Out of stock" : "Add to cart"}
        </Button>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: ProductCardData[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
