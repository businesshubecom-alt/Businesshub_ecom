"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, Heart, Package, ShoppingCart, Star, Store, Truck } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const { user, wishlistIds } = useAuth();
  const [product, setProduct] = useState<MasterProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<string>("");
  const [selectedOfferId, setSelectedOfferId] = useState<string>("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void productService.getById(params.id).then((res) => {
      if (!active) return;
      setProduct(res);
      if (res) {
        setSelectedVariant(res.variants[0]?.label ?? "");
        const approved = res.offers.filter((o) => o.isActive && o.status === "approved");
        const lowest = [...approved].sort(
          (a, b) => salePrice(a.pricePaise, a.discountPercent) - salePrice(b.pricePaise, b.discountPercent),
        )[0];
        setSelectedOfferId(lowest?.id ?? res.offers[0]?.id ?? "");
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [params.id]);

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

  const handleAddOfferToCart = async (offer: VendorOffer) => {
    await dispatch(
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
    toast.success(`Added from ${offer.vendorName} to cart`);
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
    <div className="mx-auto max-w-7xl px-4 py-8">
      <nav className="mb-4 text-xs text-muted-foreground sm:text-sm">
        <Link href="/" className="hover:text-primary">Home</Link>
        {" / "}
        <Link href={`/products?category=${product.categorySlug}`} className="hover:text-primary">{product.categoryName}</Link>
        {" / "}
        <span className="text-foreground">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Image Gallery */}
        <div>
          <div className="aspect-square overflow-hidden rounded-2xl border bg-muted">
            {product.images[activeImage] ? (
              <img src={product.images[activeImage]} alt={product.name} className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center text-muted-foreground">
                <Package className="size-16" />
              </div>
            )}
          </div>
          {product.images.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {product.images.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={cn(
                    "size-18 shrink-0 overflow-hidden rounded-lg border-2",
                    idx === activeImage ? "border-primary" : "border-transparent",
                  )}
                >
                  <img src={url} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Product Info & Selected Offer */}
        <div>
          <p className="text-xs font-bold tracking-wide text-primary uppercase">{product.brandName}</p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary sm:text-3xl">{product.name}</h1>

          <div className="mt-2 flex items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1 font-semibold text-secondary">
              <Star className="size-4 fill-primary text-primary" /> {product.ratingAvg.toFixed(1)}
            </span>
            <span className="text-muted-foreground">({product.ratingCount} ratings · {product.soldCount} sold)</span>
          </div>

          {selectedOffer ? (
            <div className="mt-5 rounded-xl border bg-muted/30 p-4">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-3xl font-extrabold text-secondary">{inr(effectivePrice)}</span>
                {selectedOffer.discountPercent > 0 ? (
                  <>
                    <span className="text-sm text-muted-foreground line-through">{inr(selectedOffer.pricePaise)}</span>
                    <span className="rounded bg-primary/15 px-2 py-0.5 text-xs font-bold text-primary">
                      {selectedOffer.discountPercent}% OFF
                    </span>
                  </>
                ) : null}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Store className="size-3.5 text-secondary" /> Sold by <strong className="text-secondary">{selectedOffer.vendorName}</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Truck className="size-3.5 text-secondary" />
                  {selectedOffer.deliveryChargePaise === 0 ? "Free delivery" : `${inr(selectedOffer.deliveryChargePaise)} shipping`} · ETA {selectedOffer.estimatedDeliveryDays}
                </span>
                <StatusBadge status={selectedOffer.stock > 0 ? "active" : "cancelled"} text={selectedOffer.stock > 0 ? `${selectedOffer.stock} in stock` : "Out of stock"} />
              </div>
            </div>
          ) : null}

          {product.variants.length > 0 ? (
            <div className="mt-5">
              <p className="text-xs font-semibold text-secondary uppercase">Select Variant</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariant(v.label)}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-sm font-medium transition",
                      selectedVariant === v.label
                        ? "border-primary bg-primary/10 text-primary"
                        : "hover:bg-muted",
                    )}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              size="lg"
              disabled={!selectedOffer || selectedOffer.stock < 1}
              onClick={() => selectedOffer && void handleAddOfferToCart(selectedOffer)}
            >
              <ShoppingCart className="size-4" /> Add Selected Offer to Cart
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
              <Heart className={cn("size-4", isWished && "fill-primary text-primary")} />
              {isWished ? "Wishlisted" : "Save to Wishlist"}
            </Button>
          </div>

          <div className="mt-6">
            <h2 className="font-bold text-secondary">Description</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{product.description}</p>
          </div>

          {Object.keys(product.specifications).length > 0 ? (
            <div className="mt-6">
              <h2 className="font-bold text-secondary">Specifications</h2>
              <dl className="mt-2 divide-y rounded-xl border text-sm">
                {Object.entries(product.specifications).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[40%_1fr] gap-2 px-3.5 py-2.5">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="font-medium text-secondary">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </div>
      </div>

      {/* Multi-Vendor Offers Comparison Section */}
      <section className="mt-12 rounded-2xl border bg-card p-6 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-secondary">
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
                  isSelected ? "border-primary bg-primary/[0.03]" : "hover:bg-muted/40",
                )}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-secondary">{offer.vendorName}</p>
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary">
                      <Star className="size-3 fill-primary" /> {offer.vendorRating.toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    SKU: {offer.sku} · Stock: {offer.stock} · Delivery:{" "}
                    {offer.deliveryChargePaise === 0 ? "Free" : inr(offer.deliveryChargePaise)} ({offer.estimatedDeliveryDays})
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-lg font-extrabold text-secondary">{inr(net)}</p>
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
                      {isSelected ? <><Check className="size-3.5" /> Selected</> : "Select"}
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
        <h2 className="mb-4 text-xl font-bold text-secondary">Ratings & Reviews</h2>
        {user ? (
          <form onSubmit={(e) => void handleReviewSubmit(e)} className="mb-6 rounded-xl border bg-card p-4 shadow-card">
            <p className="text-sm font-semibold text-secondary">Write a review</p>
            <div className="mt-2 flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} stars`}>
                  <Star className={cn("size-5", n <= rating ? "fill-primary text-primary" : "text-muted-foreground")} />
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
              <li key={r.id} className="rounded-xl border bg-card p-4 shadow-card">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-secondary">{r.reviewerName}</p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                    <Star className="size-3.5 fill-primary" /> {r.rating}/5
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
  );
}
