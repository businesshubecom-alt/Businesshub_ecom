"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Check, Heart, Package, ShoppingCart, Star, Store } from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAuth } from "@/hooks";
import { toggleWishlistItem } from "@/store/slices/authSlice";
import { addToCart } from "@/store/slices/cartSlice";
import type { MasterProduct } from "@/types";
import { inr, salePrice } from "@/utils/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function ProductCard({
  product,
  reveal = false,
  visible = true,
  index = 0,
}: {
  product: MasterProduct;
  reveal?: boolean;
  visible?: boolean;
  index?: number;
}) {
  const dispatch = useAppDispatch();
  const { user, wishlistIds } = useAuth();
  const [justAdded, setJustAdded] = useState(false);
  const [heartPopKey, setHeartPopKey] = useState(0);

  const activeOffers = product.offers.filter((o) => o.isActive && o.status === "approved");
  const bestOffer = activeOffers.length
    ? [...activeOffers].sort(
        (a, b) => salePrice(a.pricePaise, a.discountPercent) - salePrice(b.pricePaise, b.discountPercent),
      )[0]!
    : product.offers[0];

  const isWished = wishlistIds.includes(product.id);
  const effectivePrice = bestOffer ? salePrice(bestOffer.pricePaise, bestOffer.discountPercent) : 0;
  const filledStars = Math.round(product.ratingAvg);

  useEffect(() => {
    if (!justAdded) return;
    const timer = window.setTimeout(() => setJustAdded(false), 1800);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  const handleAdd = async () => {
    if (!bestOffer) return;
    const result = await dispatch(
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
    if (!("error" in result)) {
      setJustAdded(true);
      toast.success(`Added from ${bestOffer.vendorName} to cart`);
    }
  };

  const handleWish = async () => {
    if (!user) {
      toast.info("Sign in to save items to your wishlist");
      return;
    }
    setHeartPopKey((k) => k + 1);
    await dispatch(toggleWishlistItem(product.id));
    toast.success(isWished ? "Removed from wishlist" : "Saved to wishlist");
  };

  const card = (
    <article className="group relative flex flex-1 flex-col rounded-[var(--radius-card)] bg-surface p-2.5 ring-1 ring-border/75 shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]">
      <div className="group/image relative overflow-hidden rounded-xl bg-blush/40">
        <Link
          href={`/product/${product.id}`}
          className="relative block aspect-[5/4] overflow-hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          {product.images[0] ? (
            <>
              <img
                src={product.images[0]}
                alt={product.name}
                loading="lazy"
                className="size-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform group-hover:scale-[1.05] group-hover/image:scale-[1.1]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-linear-to-t from-ink/20 via-transparent to-transparent opacity-0 transition-opacity duration-300 ease-out group-hover/image:opacity-100"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-linear-to-r from-transparent via-white/25 to-transparent opacity-0 transition-[transform,opacity] duration-500 ease-out group-hover/image:translate-x-[280%] group-hover/image:opacity-100 motion-reduce:hidden"
              />
            </>
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <Package className="size-9" aria-hidden="true" />
            </div>
          )}
        </Link>

        {bestOffer && bestOffer.discountPercent > 0 ? (
          <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-full bg-royal px-2.5 py-0.5 text-[11px] font-bold tracking-tight text-white shadow-xs">
            -{bestOffer.discountPercent}%
          </span>
        ) : null}

        <button
          type="button"
          aria-label={isWished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={isWished}
          onClick={() => void handleWish()}
          className="absolute top-2.5 right-2.5 flex size-8 cursor-pointer items-center justify-center rounded-full bg-surface/95 text-foreground shadow-sm ring-1 ring-ink/10 transition-transform duration-200 hover:scale-110 hover:bg-surface focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Heart
            key={heartPopKey}
            className={cn(
              "size-4",
              heartPopKey > 0 && "animate-heart-pop",
              isWished ? "fill-crimson text-crimson" : "text-foreground",
            )}
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col px-0.5 pt-2.5 pb-0.5">
        <p className="truncate text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
          {product.brandName}
        </p>

        <Link
          href={`/product/${product.id}`}
          className="mt-0.5 line-clamp-2 rounded-sm text-sm font-semibold leading-snug text-foreground transition-colors hover:text-crimson focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          {product.name}
        </Link>

        <div className="mt-1 flex items-center gap-1.5 text-xs text-foreground">
          <span className="inline-flex items-center gap-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={cn(
                  "size-3.5 shrink-0",
                  product.ratingAvg > 0 && s <= filledStars
                    ? "fill-royal text-royal"
                    : "fill-transparent text-[#CEB8B0]",
                )}
              />
            ))}
          </span>
          <span className="font-semibold">
            {product.ratingAvg > 0 ? product.ratingAvg.toFixed(1) : "New"}
          </span>
          {product.ratingCount > 0 ? (
            <span className="text-muted-foreground">({product.ratingCount})</span>
          ) : null}
        </div>

        {activeOffers.length > 0 ? (
          <p className="mt-1 inline-flex items-center gap-1 truncate text-[11px] text-muted-foreground">
            <Store className="size-3 shrink-0 text-royal" aria-hidden="true" />
            <span className="truncate">
              {activeOffers.length > 1
                ? `${activeOffers.length} vendor offers`
                : bestOffer?.vendorName}
            </span>
          </p>
        ) : null}

        <div className="mt-auto pt-2">
          {bestOffer ? (
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="text-base font-bold text-foreground">{inr(effectivePrice)}</span>
              {bestOffer.discountPercent > 0 ? (
                <>
                  <span className="text-xs text-muted-foreground line-through">
                    {inr(bestOffer.pricePaise)}
                  </span>
                  <span className="text-[11px] font-semibold text-sale">
                    {bestOffer.discountPercent}% OFF
                  </span>
                </>
              ) : null}
            </div>
          ) : (
            <span className="text-xs font-medium text-destructive">Unavailable</span>
          )}

          <Button
            size="sm"
            className={cn(
              "mt-2 h-8.5 w-full",
              justAdded && "bg-success text-white hover:bg-success",
            )}
            disabled={!bestOffer || bestOffer.stock < 1}
            onClick={() => void handleAdd()}
          >
            {justAdded ? (
              <>
                <Check aria-hidden="true" /> Added
              </>
            ) : (
              <>
                <ShoppingCart className="size-3.5" aria-hidden="true" />
                {bestOffer && bestOffer.stock > 0 ? "Add to Cart" : "Out of Stock"}
              </>
            )}
          </Button>
        </div>
      </div>
    </article>
  );

  if (!reveal) return card;

  return (
    <div
      style={{ "--reveal-delay": `${Math.min(index, 7) * 60}ms` } as CSSProperties}
      data-visible={visible ? "true" : "false"}
      className="reveal-fade-up flex flex-1 flex-col"
    >
      {card}
    </div>
  );
}
