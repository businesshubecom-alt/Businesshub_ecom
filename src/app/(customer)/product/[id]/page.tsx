"use client";

import { useEffect, useState, type FormEvent, type MouseEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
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
  Truck,
  ZoomIn,
} from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAuth } from "@/hooks";
import { productService } from "@/services/product.service";
import { toggleWishlistItem } from "@/store/slices/authSlice";
import { addToCart } from "@/store/slices/cartSlice";
import type { MasterProduct, VendorOffer } from "@/types";
import { fmtDate, inr, salePrice } from "@/utils/format";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState, LoadingSkeleton } from "@/components/common/States";
import { ProductCard } from "@/components/customer/ProductCard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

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

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, wishlistIds } = useAuth();
  const [product, setProduct] = useState<MasterProduct | null>(null);
  const [related, setRelated] = useState<MasterProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const [selectedVariant, setSelectedVariant] = useState<string>("");
  const [selectedOfferId, setSelectedOfferId] = useState<string>("");
  const [justAdded, setJustAdded] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveImage(0);
    setZoomed(false);
    setOrigin({ x: 50, y: 50 });

    void productService.getById(params.id).then(async (res) => {
      if (!active) return;
      setProduct(res);
      if (res) {
        setSelectedVariant(res.variants[0]?.label ?? "");
        const approved = res.offers.filter((o) => o.isActive && o.status === "approved");
        const lowest = [...approved].sort(
          (a, b) => salePrice(a.pricePaise, a.discountPercent) - salePrice(b.pricePaise, b.discountPercent),
        )[0];
        setSelectedOfferId(lowest?.id ?? res.offers[0]?.id ?? "");

        const [sameCat, allList] = await Promise.all([
          productService.list({ category: res.categorySlug, limit: 8 }),
          productService.list({ limit: 8 }),
        ]);
        if (!active) return;
        const fromSame = sameCat.items.filter((item) => item.id !== res.id);
        const others = allList.items.filter(
          (item) => item.id !== res.id && !fromSame.some((c) => c.id === item.id),
        );
        setRelated([...fromSame, ...others].slice(0, 4));
      } else {
        setRelated([]);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [params.id]);

  useEffect(() => {
    if (!justAdded) return;
    const timer = window.setTimeout(() => setJustAdded(false), 1800);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={Package}
          title="Product not found"
          description="This product may have been removed or is no longer active."
          action={<Button asChild><Link href="/products">Browse Catalogue</Link></Button>}
        />
      </div>
    );
  }

  const offers = product.offers.filter((o) => o.isActive && o.status === "approved");
  const selectedOffer: VendorOffer | undefined = offers.find((o) => o.id === selectedOfferId) ?? offers[0];
  const isWished = wishlistIds.includes(product.id);
  const effectivePrice = selectedOffer ? salePrice(selectedOffer.pricePaise, selectedOffer.discountPercent) : 0;
  const gallery = buildGalleryViews(product.images, product.name);
  const activeView = gallery[activeImage] ?? gallery[0];
  const filledStars = Math.round(product.ratingAvg);

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push(`/products?category=${product.categorySlug}`);
    }
  };

  const handleImageMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setOrigin({ x, y });
  };

  const handleAddOfferToCart = async (offer: VendorOffer) => {
    const result = await dispatch(
      addToCart({
        productId: product.id,
        offerId: offer.id,
        vendorId: offer.vendorId,
        vendorName: offer.vendorName,
        productName: product.name,
        productImage: product.images[0] ?? null,
        ...(selectedVariant ? { variantLabel: selectedVariant } : {}),
        unitPricePaise: offer.pricePaise,
        discountPercent: offer.discountPercent,
        deliveryChargePaise: offer.deliveryChargePaise,
        quantity: 1,
        maxStock: offer.stock,
      }),
    );
    if (!("error" in result)) {
      setJustAdded(true);
      toast.success(`Added from ${offer.vendorName} to cart`);
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      toast.error("Please enter a review comment");
      return;
    }
    setSubmittingReview(true);
    const rev = await productService.addReview(product.id, { rating, comment });
    setProduct((prev) => (prev ? { ...prev, reviews: [rev, ...prev.reviews], ratingCount: prev.ratingCount + 1 } : prev));
    setComment("");
    setSubmittingReview(false);
    toast.success("Review submitted");
  };

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
        <div className="mb-5">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[var(--radius-button)] border border-border bg-surface px-3.5 text-sm font-semibold text-foreground shadow-xs transition-colors duration-150 hover:bg-surface-tinted hover:text-royal focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back</span>
          </button>
        </div>

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
          {/* Multi-Image Gallery with Cursor-Tracking Zoom */}
          <div className="lg:col-span-6">
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              {gallery.length > 1 ? (
                <div
                  className="flex gap-2.5 overflow-x-auto pb-1 sm:w-20 sm:shrink-0 sm:flex-col sm:overflow-x-visible sm:pb-0"
                  role="group"
                  aria-label="Product images"
                >
                  {gallery.map((item, idx) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setActiveImage(idx)}
                      aria-label={item.label}
                      aria-current={idx === activeImage ? "true" : undefined}
                      className={cn(
                        "relative size-16 shrink-0 cursor-pointer overflow-hidden rounded-[var(--radius-button)] border-2 bg-surface transition-all duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:size-20",
                        idx === activeImage
                          ? "border-royal shadow-sm ring-2 ring-royal/20"
                          : "border-border opacity-80 hover:border-royal/45 hover:opacity-100",
                      )}
                    >
                      <img src={item.url} alt="" loading="lazy" className={cn("size-full object-cover", item.frameClass)} />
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
                    <div className="flex size-full items-center justify-center text-muted-foreground">
                      <Package className="size-16" aria-hidden="true" />
                    </div>
                  )}

                  {selectedOffer && selectedOffer.discountPercent > 0 ? (
                    <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-royal px-3 py-1 text-xs font-bold tracking-tight text-white shadow-xs">
                      -{selectedOffer.discountPercent}%
                    </span>
                  ) : null}
                </div>

                {gallery.length > 1 ? (
                  <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      Image {activeImage + 1} of {gallery.length}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setActiveImage((i) => (i - 1 + gallery.length) % gallery.length)}
                        aria-label="Previous product image"
                        className="flex size-8 cursor-pointer items-center justify-center rounded-[var(--radius-button)] border border-border bg-surface text-foreground transition-colors hover:bg-surface-tinted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <ChevronLeft className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveImage((i) => (i + 1) % gallery.length)}
                        aria-label="Next product image"
                        className="flex size-8 cursor-pointer items-center justify-center rounded-[var(--radius-button)] border border-border bg-surface text-foreground transition-colors hover:bg-surface-tinted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <ChevronRight className="size-4" />
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {/* Product Details & Purchase Card */}
          <div className="lg:col-span-6">
            <div className="rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/products?category=${product.categorySlug}`}
                  className="inline-flex items-center rounded-full bg-blush px-3 py-1 text-xs font-semibold text-royal transition-colors hover:bg-royal hover:text-white"
                >
                  {product.categoryName}
                </Link>
                <span className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  {product.brandName}
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {product.name}
              </h1>

              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-sm">
                <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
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
                  {product.ratingAvg.toFixed(1)}
                </span>
                <span className="text-xs text-muted-foreground">
                  ({product.ratingCount} ratings · {product.soldCount} sold)
                </span>
              </div>

              {selectedOffer ? (
                <div className="mt-4 border-y border-border py-4">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span className="text-3xl font-extrabold tracking-tight text-foreground">
                      {inr(effectivePrice)}
                    </span>
                    {selectedOffer.discountPercent > 0 ? (
                      <>
                        <span className="text-sm text-muted-foreground line-through">
                          {inr(selectedOffer.pricePaise)}
                        </span>
                        <span className="rounded-full bg-blush px-2.5 py-0.5 text-xs font-bold text-sale">
                          {selectedOffer.discountPercent}% OFF
                        </span>
                      </>
                    ) : null}
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Truck className="size-3.5 text-royal" aria-hidden="true" />
                      {selectedOffer.deliveryChargePaise === 0
                        ? "Free delivery"
                        : `${inr(selectedOffer.deliveryChargePaise)} shipping`}{" "}
                      · ETA {selectedOffer.estimatedDeliveryDays}
                    </span>
                    <StatusBadge
                      status={selectedOffer.stock > 0 ? "active" : "cancelled"}
                      text={selectedOffer.stock > 0 ? `${selectedOffer.stock} in stock` : "Out of stock"}
                    />
                  </div>
                </div>
              ) : null}

              {product.variants.length > 0 ? (
                <div className="mt-5">
                  <p className="text-xs font-bold tracking-wide text-foreground uppercase">Select Variant</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {product.variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariant(v.label)}
                        className={cn(
                          "cursor-pointer rounded-[var(--radius-button)] border px-3 py-1.5 text-sm font-medium transition-colors",
                          selectedVariant === v.label
                            ? "border-crimson bg-blush text-crimson"
                            : "border-border text-foreground hover:bg-surface-tinted",
                        )}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Button
                  size="lg"
                  disabled={!selectedOffer || selectedOffer.stock < 1}
                  onClick={() => selectedOffer && void handleAddOfferToCart(selectedOffer)}
                  className={cn("flex-1", justAdded && "bg-success text-white hover:bg-success")}
                >
                  {justAdded ? (
                    <>
                      <Check aria-hidden="true" /> Added
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="size-4" aria-hidden="true" /> Add Selected Offer to Cart
                    </>
                  )}
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => {
                    if (!user) {
                      toast.info("Sign in to save items to wishlist");
                      return;
                    }
                    void dispatch(toggleWishlistItem(product.id));
                  }}
                >
                  <Heart className={cn("size-4", isWished && "fill-crimson text-crimson")} />
                  {isWished ? "Wishlisted" : "Save to Wishlist"}
                </Button>
              </div>

              {selectedOffer ? (
                <div className="mt-5 flex items-start gap-3 rounded-[var(--radius-button)] border border-border bg-blush/65 p-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-button)] bg-surface text-royal shadow-xs">
                    <Store className="size-4.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-medium text-muted-foreground">Sold by</p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold text-royal ring-1 ring-border">
                        <ShieldCheck className="size-3" aria-hidden="true" /> Verified vendor
                      </span>
                    </div>
                    <p className="mt-0.5 font-semibold text-foreground">{selectedOffer.vendorName}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Compare all {offers.length} vendor offer{offers.length === 1 ? "" : "s"} below.
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="mt-6">
                <h2 className="text-sm font-bold tracking-wide text-foreground uppercase">Description</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{product.description}</p>
              </div>

              {Object.keys(product.specifications).length > 0 ? (
                <div className="mt-6">
                  <h2 className="text-sm font-bold tracking-wide text-foreground uppercase">Specifications</h2>
                  <dl className="mt-2.5 overflow-hidden rounded-[var(--radius-button)] border border-border text-sm">
                    {Object.entries(product.specifications).map(([k, v], idx) => (
                      <div
                        key={k}
                        className={cn(
                          "grid grid-cols-[42%_minmax(0,1fr)] gap-3 px-4 py-2.5",
                          idx % 2 === 0 ? "bg-surface" : "bg-blush/40",
                        )}
                      >
                        <dt className="font-medium text-muted-foreground">{k}</dt>
                        <dd className="font-medium text-foreground">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Multi-Vendor Offers Comparison Section */}
        <section className="mt-12 rounded-[var(--radius-card)] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-foreground">
                Available Vendor Offers ({offers.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                Compare prices, delivery charges, and stock from independent verified vendors for this master product.
              </p>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {offers.map((offer) => {
              const net = salePrice(offer.pricePaise, offer.discountPercent);
              const isSelected = selectedOffer?.id === offer.id;
              return (
                <div
                  key={offer.id}
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 transition",
                    isSelected ? "border-crimson bg-blush/45" : "border-border hover:bg-surface-tinted/50",
                  )}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-foreground">{offer.vendorName}</p>
                      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-royal">
                        <Star className="size-3 fill-royal text-royal" /> {offer.vendorRating.toFixed(1)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      SKU: {offer.sku} · Stock: {offer.stock} · Delivery:{" "}
                      {offer.deliveryChargePaise === 0 ? "Free" : inr(offer.deliveryChargePaise)} ({offer.estimatedDeliveryDays})
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-lg font-extrabold text-foreground">{inr(net)}</p>
                      {offer.discountPercent > 0 ? (
                        <p className="text-xs text-muted-foreground line-through">{inr(offer.pricePaise)}</p>
                      ) : null}
                    </div>
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant={isSelected ? "secondary" : "outline"}
                        onClick={() => setSelectedOfferId(offer.id)}
                      >
                        {isSelected ? (
                          <>
                            <Check className="size-3.5" /> Selected
                          </>
                        ) : (
                          "Select"
                        )}
                      </Button>
                      <Button size="sm" disabled={offer.stock < 1} onClick={() => void handleAddOfferToCart(offer)}>
                        Add
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Customer Reviews */}
        <section className="mt-12 max-w-3xl">
          <h2 className="mb-4 text-xl font-bold text-foreground">Ratings &amp; Reviews</h2>
          {user ? (
            <form
              onSubmit={(e) => void handleReviewSubmit(e)}
              className="mb-6 rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-card)]"
            >
              <p className="text-sm font-semibold text-foreground">Write a review</p>
              <div className="mt-2 flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={`${n} stars`}
                    className="cursor-pointer rounded-sm p-0.5"
                  >
                    <Star className={cn("size-5", n <= rating ? "fill-royal text-royal" : "text-muted-foreground")} />
                  </button>
                ))}
              </div>
              <Textarea
                className="mt-3"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience with this product and vendor..."
              />
              <Button type="submit" size="sm" className="mt-3" disabled={submittingReview}>
                {submittingReview ? "Posting..." : "Post Review"}
              </Button>
            </form>
          ) : null}

          {product.reviews.length ? (
            <ul className="space-y-3">
              {product.reviews.map((r) => (
                <li
                  key={r.id}
                  className="rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-card)]"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-foreground">{r.reviewerName}</p>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-royal">
                      <Star className="size-3.5 fill-royal text-royal" /> {r.rating}/5
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{r.comment}</p>
                  <p className="mt-2 text-xs text-muted-foreground">{fmtDate(r.createdAt)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No reviews yet. Be the first to share feedback.</p>
          )}
        </section>
      </div>

      {/* Related Products Band */}
      {related.length ? (
        <section className="mt-12 -mb-16 border-t border-border bg-surface-tinted py-12 sm:py-14">
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  Related products
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  More in {product.categoryName} and similar picks from verified sellers.
                </p>
              </div>
              <Link
                href={`/products?category=${product.categorySlug}`}
                className="shrink-0 rounded-sm text-sm font-semibold text-royal hover:underline"
              >
                View all →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
