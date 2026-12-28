"use client";

import Link from "next/link";
import { Heart, Package, ShoppingCart, Star, Store } from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAuth } from "@/hooks";
import { toggleWishlistItem } from "@/store/slices/authSlice";
import { addToCart } from "@/store/slices/cartSlice";
import type { MasterProduct } from "@/types";
import { inr, salePrice } from "@/utils/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function ProductCard({ product }: { product: MasterProduct }) {
  const dispatch = useAppDispatch();
  const { user, wishlistIds } = useAuth();
  const activeOffers = product.offers.filter((o) => o.isActive && o.status === "approved");
  const bestOffer = activeOffers.length
    ? [...activeOffers].sort((a, b) => salePrice(a.pricePaise, a.discountPercent) - salePrice(b.pricePaise, b.discountPercent))[0]!
    : product.offers[0];

  const isWished = wishlistIds.includes(product.id);
  const effectivePrice = bestOffer ? salePrice(bestOffer.pricePaise, bestOffer.discountPercent) : 0;

  const handleAdd = async () => {
    if (!bestOffer) return;
    await dispatch(
      addToCart({
        productId: product.id,
        offerId: bestOffer.id,
        vendorId: bestOffer.vendorId,
        vendorName: bestOffer.vendorName,
        productName: product.name,
        productImage: product.images[0] ?? null,
        ...(product.variants[0]?.label ? { variantLabel: product.variants[0].label } : {}),
        unitPricePaise: bestOffer.pricePaise,
        discountPercent: bestOffer.discountPercent,
        deliveryChargePaise: bestOffer.deliveryChargePaise,
        quantity: 1,
        maxStock: bestOffer.stock,
      }),
    );
    toast.success(`Added from ${bestOffer.vendorName} to cart`);
  };

  const handleWish = async () => {
    if (!user) {
      toast.info("Sign in to save items to your wishlist");
      return;
    }
    await dispatch(toggleWishlistItem(product.id));
    toast.success(isWished ? "Removed from wishlist" : "Saved to wishlist");
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-md">
      <div className="relative aspect-square overflow-hidden bg-muted">
        <Link href={`/product/${product.id}`} className="block size-full">
          {product.images[0] ? (
            <img
              src={product.images[0]}
              alt={product.name}
              loading="lazy"
              className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <Package className="size-10" />
            </div>
          )}
        </Link>
        {bestOffer && bestOffer.discountPercent > 0 ? (
          <span className="absolute top-2.5 left-2.5 rounded-md bg-primary px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
            {bestOffer.discountPercent}% OFF
          </span>
        ) : null}
        <button
          type="button"
          aria-label={isWished ? "Remove from wishlist" : "Save to wishlist"}
          onClick={() => void handleWish()}
          className="absolute top-2.5 right-2.5 flex size-8 items-center justify-center rounded-full bg-white/90 text-secondary shadow-sm transition hover:scale-105"
        >
          <Heart className={cn("size-4", isWished && "fill-primary text-primary")} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-muted-foreground">
          <span className="truncate">{product.brandName}</span>
          <span className="inline-flex items-center gap-1 text-secondary">
            <Star className="size-3 fill-primary text-primary" />
            {product.ratingAvg > 0 ? product.ratingAvg.toFixed(1) : "New"}
          </span>
        </div>

        <Link
          href={`/product/${product.id}`}
          className="mt-1 line-clamp-2 text-sm font-semibold text-secondary hover:text-primary"
        >
          {product.name}
        </Link>

        {activeOffers.length > 0 ? (
          <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Store className="size-3 text-secondary" />
            {activeOffers.length > 1
              ? `${activeOffers.length} vendor offers from`
              : bestOffer?.vendorName}
          </p>
        ) : null}

        <div className="mt-auto pt-3">
          {bestOffer ? (
            <div className="flex items-baseline gap-2">
              <span className="text-base font-extrabold text-secondary">{inr(effectivePrice)}</span>
              {bestOffer.discountPercent > 0 ? (
                <span className="text-xs text-muted-foreground line-through">{inr(bestOffer.pricePaise)}</span>
              ) : null}
            </div>
          ) : (
            <span className="text-xs font-medium text-destructive">Unavailable</span>
          )}

          <div className="mt-2.5 flex gap-2">
            <Button
              size="sm"
              className="w-full"
              disabled={!bestOffer || bestOffer.stock < 1}
              onClick={() => void handleAdd()}
            >
              <ShoppingCart className="size-3.5" />
              {bestOffer && bestOffer.stock > 0 ? "Add to Cart" : "Out of Stock"}
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
