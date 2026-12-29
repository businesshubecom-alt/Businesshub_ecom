"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Crown,
  Gift,
  Lock,
  Pause,
  Play,
  ShieldCheck,
  Star,
  Store,
} from "lucide-react";
import type { Category, MasterProduct, PromoBanner, Vendor } from "@/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ProductCard } from "./ProductCard";

function useRevealOnce() {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

function RevealSection({
  id,
  className,
  children,
}: {
  id?: string;
  className?: string;
  children: (visible: boolean) => ReactNode;
}) {
  const { ref, visible } = useRevealOnce();
  return (
    <section
      ref={ref}
      id={id}
      data-visible={visible ? "true" : "false"}
      className={cn("reveal-fade-up", className)}
    >
      {children(visible)}
    </section>
  );
}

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
  const [hovered, setHovered] = useState(false);
  const [focusedWithin, setFocusedWithin] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const isPaused = userPaused || hovered || focusedWithin || prefersReducedMotion;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (isPaused || banners.length < 2) return;
    const id = window.setInterval(() => setSlide((s) => (s + 1) % banners.length), 6000);
    return () => window.clearInterval(id);
  }, [isPaused, banners.length]);

  const activeBanner = banners[slide] ?? banners[0]!;
  const allProducts = [...featured, ...trending, ...specialList];

  const getCategoryImage = (slug: string) =>
    allProducts.find((p) => p.categorySlug === slug && p.images[0])?.images[0] ??
    banners[0]?.imageUrl ??
    "";

  const scrollSpecial = (direction: -1 | 1) => {
    scrollerRef.current?.scrollBy({ left: direction * 320, behavior: "smooth" });
  };

  return (
    <div>
      {/* Promotional Split Hero Carousel */}
      <section
        aria-label="Featured marketplace highlights"
        aria-roledescription="carousel"
        className="bg-linear-to-br from-[#010313] via-[#0B1931] to-[#1E3C65] text-white"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocusCapture={() => setFocusedWithin(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setFocusedWithin(false);
          }
        }}
      >
        <div className="mx-auto max-w-7xl px-4 pt-8 pb-6 sm:pt-12 sm:pb-8 lg:py-14">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div key={activeBanner.id} className="min-w-0 lg:col-span-6">
              <p
                style={{ "--hero-delay": "0ms" } as CSSProperties}
                className="animate-hero-up inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-blush uppercase sm:text-sm"
              >
                <span className="size-2 rounded-full bg-crimson" aria-hidden="true" />
                {activeBanner.eyebrow}
              </p>
              <h1
                style={{ "--hero-delay": "70ms" } as CSSProperties}
                className="animate-hero-up mt-3 max-w-xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl lg:leading-[1.12]"
              >
                {activeBanner.title}
              </h1>
              <p
                style={{ "--hero-delay": "140ms" } as CSSProperties}
                className="animate-hero-up mt-4 max-w-lg text-base leading-relaxed text-blush/85 sm:text-lg"
              >
                {activeBanner.subtitle}
              </p>
              <div
                style={{ "--hero-delay": "210ms" } as CSSProperties}
                className="animate-hero-up mt-8 flex flex-wrap items-center gap-3"
              >
                <Button asChild size="lg" className="focus-visible:ring-blush focus-visible:ring-offset-ink">
                  <Link href={activeBanner.ctaHref}>{activeBanner.ctaLabel}</Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-blush/35 bg-transparent text-blush shadow-none hover:border-blush hover:bg-royal hover:text-white focus-visible:ring-blush focus-visible:ring-offset-ink"
                >
                  <Link href="#categories">View categories</Link>
                </Button>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <div className="overflow-hidden rounded-[var(--radius-card)] bg-surface p-2.5 ring-1 ring-blush/25 shadow-[0_24px_60px_rgba(1,3,19,0.45)] sm:p-3">
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-blush/40">
                  {banners.map((b, idx) => (
                    <img
                      key={b.id}
                      src={b.imageUrl}
                      alt={b.title}
                      aria-hidden={idx !== slide}
                      fetchPriority={idx === 0 ? "high" : "auto"}
                      className={cn(
                        "absolute inset-0 size-full object-cover object-center transition-opacity duration-500 ease-out",
                        idx === slide ? "opacity-100" : "pointer-events-none opacity-0",
                      )}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between gap-4 px-2 pt-3 pb-1 text-foreground">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{activeBanner.eyebrow}</p>
                    <p className="truncate text-xs text-muted-foreground">{activeBanner.title}</p>
                  </div>
                  <Link
                    href={activeBanner.ctaHref}
                    className="shrink-0 rounded-sm text-xs font-semibold text-royal hover:text-crimson hover:underline"
                  >
                    Explore →
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {banners.length > 1 ? (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-blush/15 pt-4">
              <div className="flex items-center gap-2" role="group" aria-label="Choose a banner">
                {banners.map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-label={`Banner ${idx + 1}: ${b.title}`}
                    aria-current={idx === slide ? "true" : undefined}
                    onClick={() => setSlide(idx)}
                    className={cn(
                      "h-2 cursor-pointer rounded-full transition-all duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink",
                      idx === slide ? "w-7 bg-crimson" : "w-2 bg-blush/40 hover:bg-blush/80",
                    )}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setUserPaused((p) => !p)}
                  aria-pressed={userPaused}
                  aria-label={userPaused ? "Resume slideshow" : "Pause slideshow"}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[var(--radius-button)] border border-blush/25 bg-royal/65 px-3 text-xs font-medium text-blush transition-colors hover:bg-royal hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                >
                  {userPaused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
                  <span>{userPaused ? "Play" : "Pause"}</span>
                </button>
                <button
                  type="button"
                  aria-label="Previous banner"
                  onClick={() => setSlide((s) => (s - 1 + banners.length) % banners.length)}
                  className="flex size-9 cursor-pointer items-center justify-center rounded-[var(--radius-button)] border border-blush/25 bg-royal/65 text-blush transition-colors hover:bg-royal hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                >
                  <ArrowLeft className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next banner"
                  onClick={() => setSlide((s) => (s + 1) % banners.length)}
                  className="flex size-9 cursor-pointer items-center justify-center rounded-[var(--radius-button)] border border-blush/25 bg-royal/65 text-blush transition-colors hover:bg-royal hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                >
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4">
        {/* Elevated Trust Cards */}
        <RevealSection className="mt-6 sm:mt-8">
          {(visible) => (
            <div role="region" aria-label="Marketplace guarantees" className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  Icon: Store,
                  step: "01",
                  title: "Multi-Vendor Offers",
                  text: "Compare prices & delivery across verified sellers on one product.",
                  badgeClass:
                    "bg-linear-to-b from-[#FF2A42] to-[#D90019] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_18px_-4px_rgba(255,0,30,0.42)]",
                  accentBar: "bg-linear-to-r from-crimson via-[#FF4D62] to-crimson",
                  ringHover: "hover:ring-crimson/35",
                  glowClass: "bg-crimson/[0.08]",
                },
                {
                  Icon: ShieldCheck,
                  step: "02",
                  title: "KYC-Verified Stores",
                  text: "Every vendor is reviewed and approved by Admin before selling.",
                  badgeClass:
                    "bg-linear-to-b from-[#2A5186] to-[#1E3C65] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_8px_18px_-4px_rgba(30,60,101,0.45)]",
                  accentBar: "bg-linear-to-r from-royal via-[#3664A3] to-royal",
                  ringHover: "hover:ring-royal/40",
                  glowClass: "bg-royal/[0.08]",
                },
                {
                  Icon: Lock,
                  step: "03",
                  title: "Secure Accounts & Cart",
                  text: "Checkout once for items from multiple vendors with private account safety.",
                  badgeClass:
                    "bg-linear-to-b from-[#1E3C65] to-[#010313] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_8px_18px_-4px_rgba(1,3,19,0.5)]",
                  accentBar: "bg-linear-to-r from-ink via-royal to-ink",
                  ringHover: "hover:ring-ink/35",
                  glowClass: "bg-ink/[0.06]",
                },
              ].map(({ Icon, step, title, text, badgeClass, accentBar, ringHover, glowClass }, index) => (
                <div
                  key={title}
                  style={{ "--reveal-delay": `${index * 60}ms` } as CSSProperties}
                  data-visible={visible ? "true" : "false"}
                  className="reveal-fade-up flex"
                >
                  <div
                    className={cn(
                      "group relative flex w-full items-center gap-4 overflow-hidden rounded-[var(--radius-card)] bg-surface px-5 py-5 ring-1 ring-border shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]",
                      ringHover,
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn("pointer-events-none absolute inset-x-0 top-0 h-1", accentBar)}
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute -top-10 -right-10 size-28 rounded-full blur-2xl transition-transform duration-300 ease-out group-hover:scale-125",
                        glowClass,
                      )}
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-linear-to-r from-transparent via-blush/55 to-transparent opacity-0 transition-[transform,opacity] duration-500 ease-out group-hover:translate-x-[280%] group-hover:opacity-100 motion-reduce:hidden"
                    />
                    <span
                      className={cn(
                        "relative flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-button)] transition-transform duration-300 ease-out group-hover:scale-105",
                        badgeClass,
                      )}
                    >
                      <Icon className="size-5.5" aria-hidden="true" />
                    </span>
                    <div className="relative min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[15px] font-bold tracking-tight text-foreground">{title}</p>
                        <span
                          aria-hidden="true"
                          className="rounded-full bg-blush px-2 py-0.5 text-[10px] font-bold tracking-wider text-royal"
                        >
                          {step}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">{text}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </RevealSection>

        {/* Categories */}
        <RevealSection id="categories" className="mt-12 scroll-mt-28">
          {(visible) => (
            <>
              <div className="mb-5 flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    Shop by Category
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Browse curated departments from independent stores.
                  </p>
                </div>
                <Link href="/products" className="shrink-0 text-sm font-semibold text-royal hover:underline">
                  Explore all →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {categories.map((cat, index) => {
                  const categoryImage = getCategoryImage(cat.slug);
                  return (
                    <div
                      key={cat.id}
                      style={{ "--reveal-delay": `${Math.min(index, 7) * 60}ms` } as CSSProperties}
                      data-visible={visible ? "true" : "false"}
                      className="reveal-fade-up"
                    >
                      <Link
                        href={`/products?category=${cat.slug}`}
                        className="group relative block aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-ink shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:aspect-[5/4]"
                      >
                        {categoryImage ? (
                          <img
                            src={categoryImage}
                            alt={cat.name}
                            loading="lazy"
                            className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.06]"
                          />
                        ) : null}
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-linear-to-t from-[#010313]/92 via-[#1E3C65]/45 to-transparent"
                        />
                        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                          <p className="text-base font-bold tracking-tight text-white sm:text-lg">
                            {cat.name}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-[11px] text-blush/85">
                            {cat.subcategories.map((s) => s.name).join(" · ")}
                          </p>
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </RevealSection>

        {/* Featured Products Grid */}
        <RevealSection className="mt-14">
          {(visible) => (
            <>
              <div className="mb-5 flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    Featured Products
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Popular items shoppers are comparing across sellers.
                  </p>
                </div>
                <Link href="/products?sort=popular" className="shrink-0 text-sm font-semibold text-royal hover:underline">
                  View all →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                {featured.map((product, index) => (
                  <ProductCard key={product.id} product={product} reveal visible={visible} index={index} />
                ))}
              </div>
            </>
          )}
        </RevealSection>

        {/* Special Product List Horizontal Scroller */}
        <RevealSection className="mt-16">
          {(visible) => (
            <>
              <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-crimson uppercase">
                    <Gift className="size-3.5" aria-hidden="true" /> Special Product List
                  </span>
                  <h2 className="mt-1 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    Curated Partner &amp; Contest-Eligible Deals
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <div className="hidden items-center gap-1.5 sm:flex">
                    <button
                      type="button"
                      onClick={() => scrollSpecial(-1)}
                      aria-label="Scroll special deals left"
                      className="flex size-9 cursor-pointer items-center justify-center rounded-[var(--radius-button)] border border-border bg-surface text-foreground shadow-xs transition-colors hover:bg-surface-tinted"
                    >
                      <ChevronLeft className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollSpecial(1)}
                      aria-label="Scroll special deals right"
                      className="flex size-9 cursor-pointer items-center justify-center rounded-[var(--radius-button)] border border-border bg-surface text-foreground shadow-xs transition-colors hover:bg-surface-tinted"
                    >
                      <ChevronRight className="size-4" />
                    </button>
                  </div>
                  <Link href="/products" className="shrink-0 pl-1 text-sm font-semibold text-royal hover:underline">
                    Shop deals →
                  </Link>
                </div>
              </div>
              <div
                ref={scrollerRef}
                className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:gap-5 sm:px-0"
              >
                {specialList.map((product, index) => (
                  <div
                    key={product.id}
                    className="flex w-[74%] min-w-[230px] max-w-[310px] shrink-0 snap-start sm:w-[44%] md:w-[32%] lg:w-[312px]"
                  >
                    <ProductCard product={product} reveal visible={visible} index={index} />
                  </div>
                ))}
              </div>
            </>
          )}
        </RevealSection>
      </div>

      {/* Trending Now on Tinted Band */}
      <RevealSection className="mt-14 border-y border-border bg-surface-tinted py-12 sm:py-14">
        {(visible) => (
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  Trending Now
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Top-rated picks loved by customers across India.
                </p>
              </div>
              <Link href="/products?sort=rating" className="shrink-0 text-sm font-semibold text-royal hover:underline">
                Top rated →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {trending.map((product, index) => (
                <ProductCard key={product.id} product={product} reveal visible={visible} index={index} />
              ))}
            </div>
          </div>
        )}
      </RevealSection>

      <div className="mx-auto max-w-7xl px-4">
        {/* Popular Verified Vendors */}
        <RevealSection className="mt-14">
          {(visible) => (
            <>
              <div className="mb-5 flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    Popular Verified Vendors
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    KYC-approved stores delivering across India.
                  </p>
                </div>
                <Link href="/products" className="shrink-0 text-sm font-semibold text-royal hover:underline">
                  Browse stores →
                </Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {vendors.map((vendor, index) => (
                  <div
                    key={vendor.id}
                    style={{ "--reveal-delay": `${Math.min(index, 7) * 60}ms` } as CSSProperties}
                    data-visible={visible ? "true" : "false"}
                    className="reveal-fade-up flex"
                  >
                    <div className="flex w-full flex-col justify-between rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)]">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-bold text-foreground">{vendor.storeName}</h3>
                          <span className="inline-flex items-center gap-1 rounded-full bg-blush px-2.5 py-0.5 text-xs font-semibold text-royal">
                            <Star className="size-3 fill-royal text-royal" aria-hidden="true" />
                            {vendor.ratingAvg.toFixed(1)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {vendor.city} · {vendor.totalOrders} orders fulfilled
                        </p>
                        <p className="mt-2 text-sm text-muted-foreground">{vendor.storeDescription}</p>
                      </div>
                      <Button asChild variant="outline" size="sm" className="mt-4 w-fit">
                        <Link href="/products">View Products</Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </RevealSection>

        {/* Membership Promotion Banner */}
        <RevealSection className="mt-14">
          {() => (
            <div className="overflow-hidden rounded-[var(--radius-card)] bg-linear-to-r from-[#010313] via-[#0B1931] to-[#1E3C65] p-6 text-white ring-1 ring-blush/20 shadow-[var(--shadow-card-hover)] sm:p-10">
              <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-crimson px-3 py-1 text-xs font-bold text-white shadow-sm">
                    <Crown className="size-3.5" aria-hidden="true" /> Bzness Hub Partner Ecosystem
                  </span>
                  <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                    Earn ₹50 Referral Credits &amp; 20% 3-Level Membership Commissions
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm text-blush/85">
                    Activate your Bzness Partner membership to earn Level 1 (10%), Level 2 (5%), and Level 3 (5%) commissions, unlock Daily Prize Contests, and manage segregated withdrawable balances.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button asChild size="lg" className="bg-crimson text-white hover:bg-crimson-hover">
                    <Link href="/account/membership">View Membership Plans</Link>
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="border-blush/35 bg-transparent text-blush hover:border-blush hover:bg-royal hover:text-white"
                  >
                    <Link href="/register">Join with Referral Code</Link>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </RevealSection>
      </div>
    </div>
  );
}
