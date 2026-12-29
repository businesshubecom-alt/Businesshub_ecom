"use client";

import { useEffect, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Package,
  ShieldCheck,
  ShoppingCart,
  Star,
  Store,
  ZoomIn,
} from "lucide-react";
import { toast } from "sonner";
import { productQuery } from "@/lib/list-search";
import { useMe } from "@/lib/auth";
import { fmtDate, inr, salePrice } from "@/lib/format";
import { useAddToCart, useToggleWishlist, useWishlistIds } from "@/lib/shop";
import { cn } from "@/lib/utils";
import { SiteLayout } from "@/components/site/SiteLayout";
import { ProductGrid } from "@/components/site/ProductCard";
import { Stars } from "@/components/site/bits";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { demoProducts } from "@/lib/demo-data";
import { getDemoProductCards, getDemoProducts } from "@/lib/demo-products";
import { getDemoOrders } from "@/lib/demo-orders";
import { getLocalProductReviews, upsertLocalProductReview } from "@/lib/local-store";
import type { getProductData } from "@/lib/catalog.server";

export type ProductDetail = Awaited<ReturnType<typeof getProductData>>;

type GalleryView = {
  key: string;
  url: string;
  label: string;
  frameClass: string;
};

function buildGalleryViews(images: string[], productName: string): GalleryView[] {
  if (!images.length) return [];
  if (images.length > 1) {
    return images.map((url, idx) => ({
      key: `${url}-${idx}`,
      url,
      label: `${productName} view ${idx + 1}`,
      frameClass: "scale-100 origin-center",
    }));
  }
  const primary = images[0]!;
  return [
    { key: `${primary}-full`, url: primary, label: `${productName} full view`, frameClass: "scale-100 origin-center" },
    { key: `${primary}-detail`, url: primary, label: `${productName} center close-up`, frameClass: "scale-[1.28] origin-center" },
    { key: `${primary}-left`, url: primary, label: `${productName} left detail`, frameClass: "scale-[1.35] origin-[22%_35%]" },
    { key: `${primary}-right`, url: primary, label: `${productName} right detail`, frameClass: "scale-[1.35] origin-[78%_65%]" },
  ];
}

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
    <div className="mb-6 rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-soft)]">
      <p className="font-semibold text-foreground">Rate this product</p>
      <div className="mt-2 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            aria-label={`${n} stars`}
            aria-pressed={rating === n}
            className="cursor-pointer rounded-sm p-0.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Star className={cn("size-6", n <= rating ? "fill-royal text-royal" : "text-muted-foreground")} />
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
  const router = useRouter();
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const [justAdded, setJustAdded] = useState(false);
  const add = useAddToCart();
  const toggle = useToggleWishlist();
  const { data: wished } = useWishlistIds();

  useEffect(() => {
    setActive(0);
    setZoomed(false);
    setOrigin({ x: 50, y: 50 });
  }, [id]);

  useEffect(() => {
    if (!justAdded) return;
    const timer = window.setTimeout(() => setJustAdded(false), 1800);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  if (!p) return null;

  const reviews = [...(localReviews ?? []), ...p.reviews];
  const price = salePrice(p.price_paise, p.discount_percent);
  const isWished = wished?.includes(p.id) ?? false;
  const gallery = buildGalleryViews(p.images, p.name);
  const activeView = gallery[active] ?? gallery[0];

  const categorySlug = p.category?.slug;
  const sameCategory = getDemoProductCards(previewProducts, categorySlug).filter((item) => item.id !== p.id);
  const fallbackOthers = getDemoProductCards(previewProducts).filter(
    (item) => item.id !== p.id && !sameCategory.some((c) => c.id === item.id),
  );
  const relatedProducts = [...sameCategory, ...fallbackOthers].slice(0, 4);

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push(p.category ? `/category/${p.category.slug}` : "/products");
    }
  };

  const handleImageMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setOrigin({ x, y });
  };

  return (
    <SiteLayout>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
        <div className="mb-5">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[var(--radius-button)] border border-border bg-surface px-3.5 text-sm font-semibold text-foreground shadow-xs transition-colors duration-150 hover:bg-blush/65 hover:text-royal focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back</span>
          </button>
        </div>

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
          <div className="lg:col-span-6">
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              {gallery.length > 1 ? (
                <div
                  className="flex gap-2.5 overflow-x-auto pb-1 sm:w-20 sm:shrink-0 sm:flex-col sm:overflow-x-visible sm:pb-0"
                  role="group"
                  aria-label="Product images"
                >
                  {gallery.map((item, i) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setActive(i)}
                      aria-label={item.label}
                      aria-current={i === active ? "true" : undefined}
                      className={cn(
                        "relative size-16 shrink-0 cursor-pointer overflow-hidden rounded-[var(--radius-button)] border-2 bg-surface transition-all duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:size-20",
                        i === active
                          ? "border-royal shadow-sm ring-2 ring-royal/20"
                          : "border-border opacity-80 hover:border-royal/45 hover:opacity-100",
                      )}
                    >
                      <img
                        src={item.url}
                        alt=""
                        loading="lazy"
                        className={cn("size-full object-cover", item.frameClass)}
                      />
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="relative flex-1">
                <div
                  onMouseEnter={() => {
                    if (activeView) setZoomed(true);
                  }}
                  onMouseMove={handleImageMouseMove}
                  onMouseLeave={() => {
                    setZoomed(false);
                    setOrigin({ x: 50, y: 50 });
                  }}
                  className={cn(
                    "relative aspect-square overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface shadow-[var(--shadow-card)]",
                    activeView && "cursor-zoom-in",
                  )}
                >
                  {activeView ? (
                    <>
                      <div className={cn("size-full transition-transform duration-200 ease-out", activeView.frameClass)}>
                        <img
                          src={activeView.url}
                          alt={activeView.label}
                          fetchPriority="high"
                          style={{
                            transformOrigin: `${origin.x}% ${origin.y}%`,
                            transform: zoomed ? "scale(1.85)" : "scale(1)",
                          }}
                          className="size-full object-cover transition-transform duration-150 ease-out will-change-transform motion-reduce:transition-none"
                        />
                      </div>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-ink/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs transition-opacity duration-200",
                          zoomed ? "opacity-0" : "opacity-100",
                        )}
                      >
                        <ZoomIn className="size-3.5" /> Hover to zoom
                      </span>
                    </>
                  ) : (
                    <span className="flex size-full items-center justify-center text-muted-foreground">
                      <Package className="size-16" aria-hidden="true" />
                    </span>
                  )}

                  {p.discount_percent > 0 ? (
                    <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-royal px-3 py-1 text-xs font-bold tracking-tight text-white shadow-xs">
                      -{p.discount_percent}%
                    </span>
                  ) : null}
                </div>

                {gallery.length > 1 ? (
                  <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      Image {active + 1} of {gallery.length}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setActive((i) => (i - 1 + gallery.length) % gallery.length)}
                        aria-label="Previous product image"
                        className="flex size-8 cursor-pointer items-center justify-center rounded-[var(--radius-button)] border border-border bg-surface text-foreground transition-colors hover:bg-blush/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <ChevronLeft className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActive((i) => (i + 1) % gallery.length)}
                        aria-label="Next product image"
                        className="flex size-8 cursor-pointer items-center justify-center rounded-[var(--radius-button)] border border-border bg-surface text-foreground transition-colors hover:bg-blush/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <ChevronRight className="size-4" />
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
              {p.category ? (
                <Link
                  href={`/category/${p.category.slug}`}
                  className="inline-flex items-center rounded-full bg-blush px-3 py-1 text-xs font-semibold text-royal transition-colors hover:bg-royal hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {p.category.name}
                </Link>
              ) : null}

              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {p.name}
              </h1>

              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                <Stars value={p.rating_avg} count={p.rating_count} />
                <span aria-hidden="true" className="text-border">
                  •
                </span>
                <span className={cn("text-xs font-semibold", p.stock > 0 ? "text-success" : "text-destructive")}>
                  {p.stock > 0 ? (p.stock <= 5 ? `Only ${p.stock} left in stock` : "In stock") : "Out of stock"}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-baseline gap-3 border-y border-border py-4">
                <span className="text-3xl font-extrabold tracking-tight text-foreground">{inr(price)}</span>
                {p.discount_percent > 0 ? (
                  <>
                    <span className="text-sm text-muted-foreground line-through">{inr(p.price_paise)}</span>
                    <span className="rounded-full bg-blush px-2.5 py-0.5 text-xs font-bold text-sale">
                      {p.discount_percent}% OFF
                    </span>
                  </>
                ) : null}
              </div>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Button
                  size="lg"
                  disabled={p.stock < 1 || add.isPending}
                  onClick={() =>
                    add.mutate(p.id, {
                      onSuccess: (added) => {
                        if (added) setJustAdded(true);
                      },
                    })
                  }
                  className={cn("flex-1", justAdded && "bg-success text-white hover:bg-success")}
                >
                  {justAdded ? (
                    <>
                      <Check aria-hidden="true" /> Added
                    </>
                  ) : (
                    <>
                      <ShoppingCart aria-hidden="true" /> Add to cart
                    </>
                  )}
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => toggle.mutate(p.id)}
                  className="sm:w-auto"
                >
                  <Heart className={cn(isWished && "fill-crimson text-crimson")} />
                  {isWished ? "Saved" : "Add to wishlist"}
                </Button>
              </div>

              <div className="mt-5 flex items-start gap-3 rounded-[var(--radius-button)] border border-border bg-blush/55 p-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-button)] bg-surface text-royal shadow-xs">
                  <Store className="size-4.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-medium text-muted-foreground">Sold by</p>
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold text-royal ring-1 ring-border">
                      <ShieldCheck className="size-3" aria-hidden="true" /> Verified seller
                    </span>
                  </div>
                  <p className="mt-0.5 font-semibold text-foreground">{p.store_name}</p>
                  {p.store_description ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">{p.store_description}</p>
                  ) : null}
                </div>
              </div>

              {p.description ? (
                <div className="mt-6">
                  <h2 className="text-sm font-bold tracking-wide text-foreground uppercase">
                    About this product
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                    {p.description}
                  </p>
                </div>
              ) : null}

              {p.specifications.length ? (
                <div className="mt-6">
                  <h2 className="text-sm font-bold tracking-wide text-foreground uppercase">
                    Specifications
                  </h2>
                  <dl className="mt-2.5 overflow-hidden rounded-[var(--radius-button)] border border-border text-sm">
                    {p.specifications.map((s, idx) => (
                      <div
                        key={s.k}
                        className={cn(
                          "grid grid-cols-[42%_minmax(0,1fr)] gap-3 px-4 py-2.5",
                          idx % 2 === 0 ? "bg-surface" : "bg-blush/35",
                        )}
                      >
                        <dt className="font-medium text-muted-foreground">{s.k}</dt>
                        <dd className="font-medium text-foreground">{s.v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <section className="mt-12 max-w-3xl">
          <h2 className="mb-4 text-xl font-bold tracking-tight text-foreground">Customer reviews</h2>
          <ReviewForm productId={p.id} />
          {reviews.length ? (
            <ul className="space-y-4">
              {reviews.map((r) => (
                <li
                  key={r.id}
                  className="rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-card)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-foreground">{r.reviewer_name}</p>
                    <Stars value={r.rating} />
                  </div>
                  {r.comment ? <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{r.comment}</p> : null}
                  <p className="mt-2.5 text-xs text-muted-foreground">{fmtDate(r.created_at)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No reviews yet. Customers can review after their order is delivered.
            </p>
          )}
        </section>
      </div>

      {relatedProducts.length ? (
        <section className="mt-12 -mb-16 border-t border-border bg-surface-tinted py-12 sm:py-14">
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  Related products
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {p.category
                    ? `More in ${p.category.name} and similar picks from independent sellers.`
                    : "More products from independent sellers."}
                </p>
              </div>
              {p.category ? (
                <Link
                  href={`/category/${p.category.slug}`}
                  className="shrink-0 rounded-sm text-sm font-semibold text-royal hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  View all
                </Link>
              ) : null}
            </div>
            <ProductGrid products={relatedProducts} />
          </div>
        </section>
      ) : null}
    </SiteLayout>
  );
}
