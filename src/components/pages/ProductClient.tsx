"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, Package, ShoppingCart, Star, Store } from "lucide-react";
import { toast } from "sonner";
import { productQuery } from "@/lib/list-search";
import { useMe } from "@/lib/auth";
import { fmtDate, inr, salePrice } from "@/lib/format";
import { useAddToCart, useToggleWishlist, useWishlistIds } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Stars } from "@/components/site/bits";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { demoProducts } from "@/lib/demo-data";
import { getDemoProducts } from "@/lib/demo-products";
import { getDemoOrders } from "@/lib/demo-orders";
import { getLocalProductReviews, upsertLocalProductReview } from "@/lib/local-store";
import type { getProductData } from "@/lib/catalog.server";

export type ProductDetail = Awaited<ReturnType<typeof getProductData>>;

function ReviewForm({ productId }: { productId: string }) {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: canReview } = useQuery({
    queryKey: ["can-review", productId, me?.id],
    enabled: !!me,
    queryFn: async () =>
      getDemoOrders().some((order) =>
        order.items.some((item) => item.product_id === productId && item.status === "delivered"),
      ),
  });

  if (!me || !canReview) return null;

  const submit = async () => {
    setSaving(true);
    upsertLocalProductReview({
      product_id: productId,
      user_id: me.id,
      reviewer_name: me.profile?.full_name || "Customer",
      rating,
      comment: comment.trim().slice(0, 1000),
    });
    setSaving(false);
    toast.success("Thanks for your review");
    setComment("");
    void qc.invalidateQueries({ queryKey: ["local-reviews", productId] });
  };

  return (
    <div className="mb-6 rounded-xl border bg-card p-4">
      <p className="font-semibold">Rate this product</p>
      <div className="mt-2 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onClick={() => setRating(n)} aria-label={`${n} stars`} aria-pressed={rating === n}>
            <Star className={cn("size-6", n <= rating ? "fill-brand text-brand" : "text-muted-foreground")} />
          </button>
        ))}
      </div>
      <Textarea
        className="mt-3"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Share what you liked or didn't like"
        aria-label="Your review"
        maxLength={1000}
      />
      <Button className="mt-3" disabled={saving} onClick={() => void submit()}>
        Submit review
      </Button>
    </div>
  );
}

export function ProductClient({
  id,
  initialProduct,
}: {
  id: string;
  initialProduct: ProductDetail;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const previewProducts = mounted ? getDemoProducts() : demoProducts;
  const demoProduct = previewProducts.find((item) => item.id === id && item.status === "approved" && item.is_active);
  const { data: fetchedProduct } = useQuery({ ...productQuery(id), initialData: initialProduct });
  const { data: localReviews } = useQuery({
    queryKey: ["local-reviews", id],
    enabled: mounted,
    queryFn: () => getLocalProductReviews(id),
  });

  const demoView = demoProduct
    ? {
        ...demoProduct,
        store_name: demoProduct.seller.store_name,
        store_description: "Trusted independent seller on Bznesshub.",
        images: demoProduct.images.map((image) => image.url),
        specifications: Object.entries(demoProduct.specifications).map(([k, v]) => ({ k, v: String(v) })),
        reviews: [
          {
            id: "demo-review-1",
            reviewer_name: "Verified Customer",
            rating: 5,
            comment: "Great quality and fast delivery.",
            created_at: "2026-12-09T12:00:00Z",
          },
        ],
      }
    : null;
  const p = fetchedProduct ?? demoView;
  const [active, setActive] = useState(0);
  const add = useAddToCart();
  const toggle = useToggleWishlist();
  const { data: wished } = useWishlistIds();

  if (!p) return null;

  const reviews = [...(localReviews ?? []), ...p.reviews];
  const price = salePrice(p.price_paise, p.discount_percent);
  const isWished = wished?.includes(p.id) ?? false;
  const image = p.images[active] ?? p.images[0];

  return (
    <SiteLayout>
      <div className="mx-auto max-w-7xl px-4 py-8">
        <nav className="mb-4 text-sm text-muted-foreground">
          <Link href="/" className="hover:underline">
            Home
          </Link>
          {p.category ? (
            <>
              {" / "}
              <Link href={`/category/${p.category.slug}`} className="hover:underline">
                {p.category.name}
              </Link>
            </>
          ) : null}
        </nav>
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <div className="aspect-square overflow-hidden rounded-2xl border bg-muted">
              {image ? (
                <img src={image} alt={p.name} fetchPriority="high" className="size-full object-cover" />
              ) : (
                <span className="flex size-full items-center justify-center text-muted-foreground">
                  <Package className="size-16" />
                </span>
              )}
            </div>
            {p.images.length > 1 ? (
              <div className="mt-3 flex gap-2 overflow-x-auto">
                {p.images.map((url, i) => (
                  <button
                    key={url}
                    onClick={() => setActive(i)}
                    aria-label={`Show picture ${i + 1}`}
                    className={cn(
                      "size-16 shrink-0 overflow-hidden rounded-lg border-2",
                      i === active ? "border-primary" : "border-transparent",
                    )}
                  >
                    <img src={url} alt="" loading="lazy" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{p.name}</h1>
            <div className="mt-2">
              <Stars value={p.rating_avg} count={p.rating_count} />
            </div>
            <p className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-extrabold">{inr(price)}</span>
              {p.discount_percent > 0 ? (
                <>
                  <span className="text-muted-foreground line-through">{inr(p.price_paise)}</span>
                  <span className="rounded-md bg-destructive/10 px-2 py-0.5 text-sm font-semibold text-destructive">
                    {p.discount_percent}% off
                  </span>
                </>
              ) : null}
            </p>
            <p className={cn("mt-2 text-sm font-medium", p.stock > 0 ? "text-success" : "text-destructive")}>
              {p.stock > 0 ? (p.stock <= 5 ? `Only ${p.stock} left in stock` : "In stock") : "Out of stock"}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" disabled={p.stock < 1 || add.isPending} onClick={() => add.mutate(p.id)}>
                <ShoppingCart /> Add to cart
              </Button>
              <Button size="lg" variant="outline" onClick={() => toggle.mutate(p.id)}>
                <Heart className={cn(isWished && "fill-destructive text-destructive")} />
                {isWished ? "Saved" : "Add to wishlist"}
              </Button>
            </div>
            <div className="mt-6 flex items-start gap-3 rounded-xl border bg-muted/40 p-4">
              <Store className="mt-0.5 size-5 shrink-0 text-primary" />
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">Sold by</p>
                <p className="font-semibold">{p.store_name}</p>
                {p.store_description ? <p className="mt-1 text-sm text-muted-foreground">{p.store_description}</p> : null}
              </div>
            </div>
            {p.description ? (
              <div className="mt-6">
                <h2 className="font-semibold">About this product</h2>
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{p.description}</p>
              </div>
            ) : null}
            {p.specifications.length ? (
              <div className="mt-6">
                <h2 className="font-semibold">Specifications</h2>
                <dl className="mt-2 divide-y rounded-lg border text-sm">
                  {p.specifications.map((s) => (
                    <div key={s.k} className="grid grid-cols-[40%_minmax(0,1fr)] gap-2 px-3 py-2">
                      <dt className="text-muted-foreground">{s.k}</dt>
                      <dd>{s.v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
          </div>
        </div>
        <section className="mt-12 max-w-3xl">
          <h2 className="mb-4 text-xl font-bold">Customer reviews</h2>
          <ReviewForm productId={p.id} />
          {reviews.length ? (
            <ul className="space-y-4">
              {reviews.map((r) => (
                <li key={r.id} className="rounded-xl border bg-card p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{r.reviewer_name}</p>
                    <Stars value={r.rating} />
                  </div>
                  {r.comment ? <p className="mt-2 text-sm text-muted-foreground">{r.comment}</p> : null}
                  <p className="mt-2 text-xs text-muted-foreground">{fmtDate(r.created_at)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No reviews yet. Customers can review after their order is delivered.</p>
          )}
        </section>
      </div>
    </SiteLayout>
  );
}
