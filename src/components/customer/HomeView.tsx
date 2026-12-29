"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Crown, Gift, ShieldCheck, Sparkles, Star, Store, Truck } from "lucide-react";
import type { Category, MasterProduct, PromoBanner, Vendor } from "@/types";
import { Button } from "@/components/ui/button";
import { ProductCard } from "./ProductCard";

export function HomeView({
  banners,
  categories,
  featured,
  trending,
  specialList,
  vendors,
}: {
  banners: PromoBanner[];
  categories: Category[];
  featured: MasterProduct[];
  trending: MasterProduct[];
  specialList: MasterProduct[];
  vendors: Vendor[];
}) {
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    if (banners.length < 2) return;
    const id = window.setInterval(() => setSlide((s) => (s + 1) % banners.length), 6000);
    return () => window.clearInterval(id);
  }, [banners.length]);

  const activeBanner = banners[slide] ?? banners[0]!;

  return (
    <div>
      {/* Promotional Hero Carousel */}
      <section className="relative overflow-hidden bg-secondary text-white">
        <div className="absolute inset-0 opacity-30">
          <img src={activeBanner.imageUrl} alt="" className="size-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-linear-to-r from-secondary via-secondary/85 to-secondary/35" />
        <div className="relative mx-auto flex min-h-[380px] max-w-7xl flex-col justify-center px-4 py-14 md:min-h-[440px]">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/20 px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="size-3.5" /> {activeBanner.eyebrow}
          </span>
          <h1 className="mt-4 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-5xl">
            {activeBanner.title}
          </h1>
          <p className="mt-3 max-w-xl text-sm text-white/80 sm:text-base">{activeBanner.subtitle}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link href={activeBanner.ctaHref}>{activeBanner.ctaLabel}</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-white/25 bg-white/10 text-white hover:bg-white/20">
              <Link href="/vendor/kyc">Sell on Bzness Hub</Link>
            </Button>
          </div>

          {banners.length > 1 ? (
            <div className="mt-8 flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous banner"
                onClick={() => setSlide((s) => (s - 1 + banners.length) % banners.length)}
                className="flex size-8 items-center justify-center rounded-full border border-white/25 bg-white/10 hover:bg-white/20"
              >
                <ArrowLeft className="size-4" />
              </button>
              <div className="flex gap-1.5">
                {banners.map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-label={`Banner ${idx + 1}`}
                    onClick={() => setSlide(idx)}
                    className={`h-2 rounded-full transition-all ${idx === slide ? "w-6 bg-primary" : "w-2 bg-white/50"}`}
                  />
                ))}
              </div>
              <button
                type="button"
                aria-label="Next banner"
                onClick={() => setSlide((s) => (s + 1) % banners.length)}
                className="flex size-8 items-center justify-center rounded-full border border-white/25 bg-white/10 hover:bg-white/20"
              >
                <ArrowRight className="size-4" />
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4">
        {/* Trust Strip */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { icon: Store, title: "Multi-Vendor Offers", text: "Compare prices & delivery across verified sellers on one product." },
            { icon: ShieldCheck, title: "KYC-Verified Stores", text: "Every vendor is reviewed and approved by Admin before selling." },
            { icon: Truck, title: "Unified Multi-Vendor Cart", text: "Checkout once for items from multiple vendors with live sub-order tracking." },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-3 rounded-xl border bg-card p-4 shadow-card">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-secondary">{title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{text}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Categories */}
        <section className="mt-12">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-xl font-bold text-secondary">Shop by Category</h2>
            <Link href="/products" className="text-sm font-semibold text-primary hover:underline">
              Explore all →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="rounded-xl border bg-card p-5 shadow-card transition hover:-translate-y-0.5 hover:border-primary/40"
              >
                <p className="font-bold text-secondary">{cat.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {cat.subcategories.map((s) => s.name).join(" · ")}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Featured Products */}
        <section className="mt-12">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-xl font-bold text-secondary">Featured Products</h2>
            <Link href="/products?sort=popular" className="text-sm font-semibold text-primary hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* Special Product List */}
        <section className="mt-12 rounded-2xl border border-primary/20 bg-primary/[0.03] p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 text-xs font-bold tracking-wide text-primary uppercase">
                <Gift className="size-3.5" /> Special Product List
              </span>
              <h2 className="mt-1 text-xl font-bold text-secondary">Curated Partner & Contest-Eligible Deals</h2>
            </div>
            <Link href="/products" className="text-sm font-semibold text-primary hover:underline">
              Shop special deals →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {specialList.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* Trending Products */}
        <section className="mt-12">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-xl font-bold text-secondary">Trending Now</h2>
            <Link href="/products?sort=rating" className="text-sm font-semibold text-primary hover:underline">
              Top rated →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {trending.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* Popular Vendors */}
        <section className="mt-12">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-xl font-bold text-secondary">Popular Verified Vendors</h2>
            <Link href="/products" className="text-sm font-semibold text-primary hover:underline">
              Browse stores →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {vendors.map((vendor) => (
              <div key={vendor.id} className="flex flex-col justify-between rounded-xl border bg-card p-5 shadow-card">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-secondary">{vendor.storeName}</h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                      <Star className="size-3 fill-primary" /> {vendor.ratingAvg.toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{vendor.city} · {vendor.totalOrders} orders fulfilled</p>
                  <p className="mt-2 text-sm text-muted-foreground">{vendor.storeDescription}</p>
                </div>
                <Button asChild variant="outline" size="sm" className="mt-4 w-fit">
                  <Link href="/products">View Products</Link>
                </Button>
              </div>
            ))}
          </div>
        </section>

        {/* Membership Promotion Banner */}
        <section className="mt-14 overflow-hidden rounded-2xl bg-secondary p-6 text-white shadow-md sm:p-10">
          <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">
                <Crown className="size-3.5" /> Bzness Hub Partner Ecosystem
              </span>
              <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                Earn ₹50 Referral Credits & 20% 3-Level Membership Commissions
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-white/80">
                Activate your Bzness Partner membership to earn Level 1 (10%), Level 2 (5%), and Level 3 (5%) commissions, unlock Daily Prize Contests, and manage segregated withdrawable balances.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-primary text-white hover:bg-primary/90">
                <Link href="/account/membership">View Membership Plans</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-white/25 bg-white/10 text-white hover:bg-white/20">
                <Link href="/register">Join with Referral Code</Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
