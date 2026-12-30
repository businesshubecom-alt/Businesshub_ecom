"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Crown,
  Gift,
  Lock,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
} from "lucide-react";
import type { AdvertisementBanner, Category, MasterProduct, PromoBanner, Vendor } from "@/types";
import { AD_BANNER_THEMES } from "@/lib/banner-themes";
import { isMockApiMode } from "@/lib/api";
import { getMockDb } from "@/services/mocks/store";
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
  banners: initialBanners,
  adBanners: initialAdBanners,
  categories,
  featured,
  trending,
  specialList,
  vendors,
}: {
  banners: PromoBanner[];
  adBanners: AdvertisementBanner[];
  categories: Category[];
  featured: MasterProduct[];
  trending: MasterProduct[];
  specialList: MasterProduct[];
  vendors: Vendor[];
}) {
  const [banners, setBanners] = useState<PromoBanner[]>(initialBanners);
  const [adBanners, setAdBanners] = useState<AdvertisementBanner[]>(initialAdBanners);
  const [slide, setSlide] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focusedWithin, setFocusedWithin] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isMockApiMode()) return;
    const db = getMockDb();
    const activeHero = db.promoBanners
      .filter((b) => b.isActive ?? true)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    const activeAds = db.adBanners
      .filter((b) => b.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    setBanners(activeHero);
    setAdBanners(activeAds);
    setSlide(0);
  }, []);

  const isPaused = hovered || focusedWithin || prefersReducedMotion;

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

  const activeBanner = banners[slide] ?? banners[0] ?? null;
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
      {activeBanner ? (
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
        </div>
      </section>
      ) : null}

      <div className="mx-auto max-w-7xl px-4">
        {/* Admin-Managed Promotional Advertisement Banners */}
        {adBanners.length > 0 ? (
        <RevealSection className="mt-6 sm:mt-8">
          {(visible) => {
            const isMarquee = adBanners.length > 2;
            const marqueeDurationSec = Math.max(18, adBanners.length * 7);

            const renderAdCard = (
              ad: AdvertisementBanner,
              index: number,
              options?: { spanClass?: string; keyPrefix?: string; isDuplicate?: boolean },
            ) => {
              const theme = AD_BANNER_THEMES[ad.theme] ?? AD_BANNER_THEMES.navy;
              const isDuplicate = options?.isDuplicate ?? false;
              return (
                <div
                  key={`${options?.keyPrefix ?? "ad"}-${ad.id}`}
                  style={
                    isMarquee
                      ? undefined
                      : ({ "--reveal-delay": `${Math.min(index, 5) * 70}ms` } as CSSProperties)
                  }
                  data-visible={visible ? "true" : "false"}
                  className={cn(
                    "flex",
                    isMarquee
                      ? "w-[85vw] max-w-[360px] shrink-0 sm:w-[480px] sm:max-w-none lg:w-[590px]"
                      : cn("reveal-fade-up", options?.spanClass),
                  )}
                >
                  <Link
                    href={ad.ctaHref}
                    tabIndex={isDuplicate ? -1 : undefined}
                    className={cn(
                      "group relative flex w-full flex-col justify-between gap-5 overflow-hidden rounded-[var(--radius-card)] p-5 shadow-[var(--shadow-card)] transition-[box-shadow] duration-300 ease-out hover:shadow-[var(--shadow-card-hover)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:min-h-[208px] sm:flex-row sm:items-stretch sm:p-6",
                      theme.surfaceClass,
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute -right-12 -bottom-12 size-44 rounded-full blur-3xl transition-transform duration-300 group-hover:scale-125",
                        theme.glowClass,
                      )}
                    />
                    <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <span
                          className={cn(
                            "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase",
                            theme.badgeClass,
                          )}
                        >
                          <Sparkles className="size-3" aria-hidden="true" />
                          {ad.badge}
                        </span>
                        <h2 className="mt-3 line-clamp-2 text-xl font-extrabold leading-tight tracking-tight text-white sm:text-2xl">
                          {ad.title}
                        </h2>
                        <p className="mt-1.5 line-clamp-2 max-w-md text-xs leading-relaxed text-blush/90 sm:text-sm">
                          {ad.description}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "mt-4 inline-flex w-fit items-center gap-1.5 rounded-[var(--radius-button)] px-4 py-2 text-xs font-bold shadow-sm transition-colors sm:text-sm",
                          theme.ctaClass,
                        )}
                      >
                        {ad.ctaLabel}
                        <ArrowRight
                          className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>

                    {ad.imageUrl ? (
                      <div className="relative z-10 aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-surface/10 ring-1 ring-white/25 shadow-[0_14px_30px_rgba(1,3,19,0.35)] sm:aspect-square sm:w-36 sm:self-center lg:w-40">
                        <img
                          src={ad.imageUrl}
                          alt={isDuplicate ? "" : ad.title}
                          loading="lazy"
                          className="size-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-105"
                        />
                      </div>
                    ) : null}
                  </Link>
                </div>
              );
            };

            if (isMarquee) {
              return (
                <div
                  role="region"
                  aria-label="Promotional advertisements"
                  className="ad-marquee-viewport no-scrollbar -mx-4 -my-3 overflow-hidden px-4 py-3 sm:mx-0 sm:px-0"
                >
                  <div
                    className="ad-marquee-track flex w-max"
                    style={{ animationDuration: `${marqueeDurationSec}s` }}
                  >
                    <div className="flex shrink-0 gap-4 pr-4 sm:gap-5 sm:pr-5">
                      {adBanners.map((ad, index) =>
                        renderAdCard(ad, index, { keyPrefix: "primary" }),
                      )}
                    </div>
                    <div
                      aria-hidden="true"
                      className="ad-marquee-duplicate flex shrink-0 gap-4 pr-4 sm:gap-5 sm:pr-5"
                    >
                      {adBanners.map((ad, index) =>
                        renderAdCard(ad, index, { keyPrefix: "dup", isDuplicate: true }),
                      )}
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                role="region"
                aria-label="Promotional advertisements"
                className={cn(
                  "grid grid-cols-1 gap-4 lg:gap-5",
                  adBanners.length === 2 && "md:grid-cols-2 lg:grid-cols-12",
                )}
              >
                {adBanners.map((ad, index) =>
                  renderAdCard(ad, index, {
                    spanClass:
                      adBanners.length === 2 ? (index === 0 ? "lg:col-span-7" : "lg:col-span-5") : "",
                  }),
                )}
              </div>
            );
          }}
        </RevealSection>
        ) : null}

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
                      "group relative flex w-full items-center gap-4 overflow-hidden rounded-[var(--radius-card)] bg-surface px-5 py-5 ring-1 ring-border shadow-[var(--shadow-card)] transition-[box-shadow] duration-300 ease-out hover:shadow-[var(--shadow-card-hover)]",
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
          {(visible) => {
            const hasMoreCategories = categories.length > 4;
            const visibleCategories =
              showAllCategories || !hasMoreCategories ? categories : categories.slice(0, 4);

            return (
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
                {hasMoreCategories ? (
                  <button
                    type="button"
                    aria-expanded={showAllCategories}
                    onClick={() => setShowAllCategories((prev) => !prev)}
                    className="shrink-0 cursor-pointer text-sm font-semibold text-royal hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-sm"
                  >
                    {showAllCategories ? "Show less" : `Explore all (${categories.length}) →`}
                  </button>
                ) : (
                  <Link href="/products" className="shrink-0 text-sm font-semibold text-royal hover:underline">
                    Explore all →
                  </Link>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {visibleCategories.map((cat, index) => {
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
                        className="group relative block aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-ink shadow-[var(--shadow-card)] transition-[box-shadow] duration-200 ease-out hover:shadow-[var(--shadow-card-hover)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:aspect-[5/4]"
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
            );
          }}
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
                    <div className="flex w-full flex-col justify-between rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-[var(--shadow-card)] transition-[box-shadow,border-color] duration-200 hover:border-royal/30 hover:shadow-[var(--shadow-card-hover)]">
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
