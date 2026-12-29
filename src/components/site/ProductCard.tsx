"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Check, Heart, Package, ShoppingCart } from "lucide-react";
import type { ProductCardData } from "@/lib/cards";
import { inr, salePrice } from "@/lib/format";
import { useAddToCart, useToggleWishlist, useWishlistIds } from "@/lib/shop";
import { getDemoRole } from "@/lib/demo-session";
import { useMe } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Stars } from "./bits";

export function ProductCard({
  product: p,
  reveal = false,
  visible = true,
  index = 0,
}: {
  product: ProductCardData;
  reveal?: boolean;
  visible?: boolean;
  index?: number;
}) {
  const add = useAddToCart();
  const toggle = useToggleWishlist();
  const { data: me } = useMe();
  const { data: wished } = useWishlistIds();
  const [justAdded, setJustAdded] = useState(false);
  const [heartPopKey, setHeartPopKey] = useState(0);

  const isWished = wished?.includes(p.id) ?? false;
  const previewOnly = Boolean(p.preview && me && !getDemoRole());
  const price = salePrice(p.price_paise, p.discount_percent);

  useEffect(() => {
    if (!justAdded) return;
    const timer = window.setTimeout(() => setJustAdded(false), 1800);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  const handleAdd = () => {
    add.mutate(p.id, {
      onSuccess: (added) => {
        if (added) setJustAdded(true);
      },
    });
  };

  const handleWishlist = () => {
    setHeartPopKey((k) => k + 1);
    toggle.mutate(p.id);
  };

  const card = (
    <article className="group relative flex flex-1 flex-col rounded-[var(--radius-card)] bg-surface p-2.5 ring-1 ring-border/75 shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]">
      <div className="group/image relative overflow-hidden rounded-xl bg-blush/40">
        <Link
          href={`/product/${p.id}`}
          className="relative block aspect-[5/4] overflow-hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          {p.image ? (
            <>
              <img
                src={p.image}
                alt={p.name}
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
            <span className="flex size-full items-center justify-center text-muted-foreground">
              <Package className="size-9" aria-hidden="true" />
            </span>
          )}
        </Link>

        {p.discount_percent > 0 ? (
          <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-full bg-royal px-2.5 py-0.5 text-[11px] font-bold tracking-tight text-white shadow-xs">
            -{p.discount_percent}%
          </span>
        ) : null}

        {p.preview ? (
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-full bg-surface/95 px-2 py-0.5 text-[10px] font-semibold text-foreground shadow-xs">
            Preview
          </span>
        ) : null}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWished ? `Remove ${p.name} from wishlist` : `Add ${p.name} to wishlist`}
          aria-pressed={isWished}
          disabled={previewOnly}
          className="absolute top-2.5 right-2.5 flex size-8 cursor-pointer items-center justify-center rounded-full bg-surface/95 text-foreground shadow-sm ring-1 ring-ink/10 transition-transform duration-200 hover:scale-110 hover:bg-surface focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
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
          Sold by {p.store_name || "Marketplace seller"}
        </p>

        <Link
          href={`/product/${p.id}`}
          className="mt-0.5 line-clamp-2 rounded-sm text-sm font-semibold leading-snug text-foreground transition-colors hover:text-royal focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          {p.name}
        </Link>

        <div className="mt-1">
          <Stars value={p.rating_avg} count={p.rating_count} />
        </div>

        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-base font-bold text-foreground">{inr(price)}</span>
          {p.discount_percent > 0 ? (
            <>
              <span className="text-xs text-muted-foreground line-through">{inr(p.price_paise)}</span>
              <span className="text-[11px] font-semibold text-sale">{p.discount_percent}% OFF</span>
            </>
          ) : null}
        </p>

        <div className="mt-auto pt-2.5">
          <Button
            size="sm"
            disabled={p.stock < 1 || add.isPending || previewOnly}
            onClick={handleAdd}
            className={cn(
              "h-8.5 w-full",
              justAdded && "bg-success text-white hover:bg-success",
            )}
          >
            {justAdded ? (
              <>
                <Check aria-hidden="true" /> Added
              </>
            ) : (
              <>
                <ShoppingCart aria-hidden="true" />{" "}
                {previewOnly ? "Preview only" : p.stock < 1 ? "Out of stock" : "Add to cart"}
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

export function ProductGrid({
  products,
  reveal = false,
  visible = true,
}: {
  products: ProductCardData[];
  reveal?: boolean;
  visible?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p, index) => (
        <ProductCard key={p.id} product={p} reveal={reveal} visible={visible} index={index} />
      ))}
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col rounded-[var(--radius-card)] bg-surface p-2.5 ring-1 ring-border/75 shadow-[var(--shadow-card)]" aria-hidden="true">
      <Skeleton className="aspect-[5/4] w-full rounded-xl bg-blush" />
      <div className="space-y-1.5 px-0.5 pt-2.5 pb-0.5">
        <Skeleton className="h-3 w-2/3 bg-blush" />
        <Skeleton className="h-4 w-full bg-blush" />
        <Skeleton className="h-3.5 w-24 bg-blush" />
        <Skeleton className="h-5 w-28 bg-blush" />
        <Skeleton className="mt-1 h-8.5 w-full rounded-[var(--radius-button)] bg-blush" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4" aria-label="Loading products">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
