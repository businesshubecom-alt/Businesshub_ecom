"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Lock,
  PackageCheck,
  Pause,
  Play,
  ShieldCheck,
  Store,
} from "lucide-react";
import { demoProducts } from "@/lib/demo-data";
import { inr, salePrice } from "@/lib/format";
import { homeQuery } from "@/lib/list-search";
import type { ProductCardData } from "@/lib/cards";
import { cn } from "@/lib/utils";
import { SiteLayout } from "@/components/site/SiteLayout";
import { ProductCard, ProductGrid, ProductGridSkeleton } from "@/components/site/ProductCard";
import { EmptyState } from "@/components/site/bits";
import { Button } from "@/components/ui/button";
import { getDemoRole } from "@/lib/demo-session";
import { getDemoProductCards, getDemoProducts } from "@/lib/demo-products";

export type HomeData = {
  categories: { id: string; name: string; slug: string }[];
  trending: ProductCardData[];
  latest: ProductCardData[];
  best: ProductCardData[];
};

type HeroSlide = {
  key: string;
  image: string;
  imageAlt: string;
  eyebrow: string;
  title: string;
  description: string;
  captionTitle: string;
  captionMeta: string;
  product?: ProductCardData;
};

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

function partitionHomeSections(
  trendingSrc: ProductCardData[],
  latestSrc: ProductCardData[],
  bestSrc: ProductCardData[],
) {
  const totalUnique = new Set([...trendingSrc, ...latestSrc, ...bestSrc].map((p) => p.id)).size;
  const targetSize = totalUnique >= 12 ? 4 : Math.max(1, Math.floor(totalUnique / 3));
  const used = new Set<string>();

  const takeUnique = (source: ProductCardData[], count: number) => {
    const picked: ProductCardData[] = [];
    for (const item of source) {
      if (picked.length >= count) break;
      if (!used.has(item.id)) {
        used.add(item.id);
        picked.push(item);
      }
    }
    return picked;
  };

  let trending = takeUnique(trendingSrc, targetSize);
  let latest = takeUnique(latestSrc, targetSize);
  let best = takeUnique(bestSrc, targetSize);

  if (!trending.length) trending = trendingSrc.slice(0, 4);
  if (!latest.length) latest = latestSrc.slice(0, 4);
  if (!best.length) best = bestSrc.slice(0, 4);

  return { trending, latest, best };
}

function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focusedWithin, setFocusedWithin] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const activeSlide = slides[activeIndex] ?? slides[0]!;
  const isPaused = userPaused || hovered || focusedWithin || prefersReducedMotion;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (isPaused || slides.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isPaused, slides.length]);

  const showPrevious = () => setActiveIndex((index) => (index - 1 + slides.length) % slides.length);
  const showNext = () => setActiveIndex((index) => (index + 1) % slides.length);

  return (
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
          <div key={activeSlide.key} className="lg:col-span-6">
            <p
              style={{ "--hero-delay": "0ms" } as CSSProperties}
              className="animate-hero-up inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-blush uppercase sm:text-sm"
            >
              <span className="size-2 rounded-full bg-crimson" aria-hidden="true" />
              {activeSlide.eyebrow}
            </p>
            <h1
              style={{ "--hero-delay": "70ms" } as CSSProperties}
              className="animate-hero-up mt-3 max-w-xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl lg:leading-[1.12]"
            >
              {activeSlide.title}
            </h1>
            <p
              style={{ "--hero-delay": "140ms" } as CSSProperties}
              className="animate-hero-up mt-4 max-w-lg text-base leading-relaxed text-blush/85 sm:text-lg"
            >
              {activeSlide.description}
            </p>
            <div
              style={{ "--hero-delay": "210ms" } as CSSProperties}
              className="animate-hero-up mt-8 flex flex-wrap items-center gap-3"
            >
              <Button
                asChild
                variant="brand"
                size="lg"
                className="focus-visible:ring-blush focus-visible:ring-offset-ink"
              >
                <Link href={activeSlide.product ? `/product/${activeSlide.product.id}` : "/products"}>
                  Shop now
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="border-blush/35 bg-transparent text-blush shadow-none hover:border-blush hover:bg-royal hover:text-white focus-visible:ring-blush focus-visible:ring-offset-ink"
              >
                <Link href="#categories">View categories</Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-[var(--radius-card)] bg-surface p-2.5 ring-1 ring-blush/25 shadow-[0_24px_60px_rgba(1,3,19,0.45)] sm:p-3">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-blush/40">
                {slides.map((slide, index) => (
                  <img
                    key={slide.key}
                    src={slide.image}
                    alt={slide.imageAlt}
                    aria-hidden={index !== activeIndex}
                    fetchPriority={index === 0 ? "high" : "auto"}
                    className={cn(
                      "absolute inset-0 size-full object-cover object-center transition-opacity duration-500 ease-out",
                      index === activeIndex ? "opacity-100" : "pointer-events-none opacity-0",
                    )}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between gap-4 px-2 pt-3 pb-1 text-foreground">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{activeSlide.captionTitle}</p>
                  <p className="truncate text-xs text-muted-foreground">{activeSlide.captionMeta}</p>
                </div>
                {activeSlide.product ? (
                  <Link
                    href={`/product/${activeSlide.product.id}`}
                    className="shrink-0 rounded-sm text-xs font-semibold text-royal hover:text-crimson hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    View item →
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {slides.length > 1 ? (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-blush/15 pt-4">
            <div className="flex items-center gap-2" role="group" aria-label="Choose a slide">
              {slides.map((slide, index) => (
                <button
                  key={slide.key}
                  type="button"
                  aria-label={`Show slide ${index + 1}: ${slide.title}`}
                  aria-current={index === activeIndex ? "true" : undefined}
                  onClick={() => setActiveIndex(index)}
                  className={cn(
                    "h-2 cursor-pointer rounded-full transition-all duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink",
                    index === activeIndex ? "w-7 bg-crimson" : "w-2 bg-blush/40 hover:bg-blush/80",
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
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[var(--radius-button)] border border-blush/25 bg-royal/65 px-3 text-xs font-medium text-blush transition-colors duration-200 hover:bg-royal hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              >
                {userPaused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
                <span>{userPaused ? "Play" : "Pause"}</span>
              </button>
              <button
                type="button"
                onClick={showPrevious}
                aria-label="Previous slide"
                className="flex size-9 cursor-pointer items-center justify-center rounded-[var(--radius-button)] border border-blush/25 bg-royal/65 text-blush transition-colors duration-200 hover:bg-royal hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              >
                <ArrowLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={showNext}
                aria-label="Next slide"
                className="flex size-9 cursor-pointer items-center justify-center rounded-[var(--radius-button)] border border-blush/25 bg-royal/65 text-blush transition-colors duration-200 hover:bg-royal hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blush focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              >
                <ArrowRight className="size-4" />
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function TrendingShelf({
  products,
  isLoading,
}: {
  products: ProductCardData[];
  isLoading: boolean;
}) {
  if (!isLoading && !products.length) return null;
  return (
    <RevealSection className="mt-14">
      {(visible) => (
        <>
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Trending products
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Popular items shoppers are buying right now.
              </p>
            </div>
            <Link
              href="/products?sort=popular"
              className="shrink-0 rounded-sm text-sm font-semibold text-link hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              View all
            </Link>
          </div>
          {isLoading ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <ProductGrid products={products} reveal visible={visible} />
          )}
        </>
      )}
    </RevealSection>
  );
}

function LatestScroller({
  products,
  isLoading,
}: {
  products: ProductCardData[];
  isLoading: boolean;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  if (!isLoading && !products.length) return null;

  const scrollBy = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 340, behavior: "smooth" });
  };

  return (
    <RevealSection className="mt-16">
      {(visible) => (
        <>
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Latest arrivals
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Fresh listings recently added by verified stores.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-1.5 sm:flex">
                <button
                  type="button"
                  onClick={() => scrollBy(-1)}
                  aria-label="Scroll latest products left"
                  className="flex size-9 cursor-pointer items-center justify-center rounded-[var(--radius-button)] border border-border bg-surface text-foreground shadow-xs transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollBy(1)}
                  aria-label="Scroll latest products right"
                  className="flex size-9 cursor-pointer items-center justify-center rounded-[var(--radius-button)] border border-border bg-surface text-foreground shadow-xs transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
              <Link
                href="/products?sort=newest"
                className="shrink-0 rounded-sm pl-2 text-sm font-semibold text-link hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                View all
              </Link>
            </div>
          </div>

          {isLoading ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <div
              ref={scrollerRef}
              className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:gap-5 sm:px-0"
            >
              {products.map((product, index) => (
                <div
                  key={product.id}
                  className="flex w-[72%] min-w-[220px] max-w-[310px] shrink-0 snap-start sm:w-[44%] md:w-[32%] lg:w-[312px]"
                >
                  <ProductCard product={product} reveal visible={visible} index={index} />
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </RevealSection>
  );
}

function BestSellersBand({
  products,
  isLoading,
}: {
  products: ProductCardData[];
  isLoading: boolean;
}) {
  if (!isLoading && !products.length) return null;
  return (
    <RevealSection className="mt-16 -mb-16 border-y border-border/80 bg-surface-tinted py-12 sm:py-14">
      {(visible) => (
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Best sellers
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Top-rated picks loved by customers across India.
              </p>
            </div>
            <Link
              href="/products?sort=rating"
              className="shrink-0 rounded-sm text-sm font-semibold text-link hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              View all
            </Link>
          </div>
          {isLoading ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <ProductGrid products={products} reveal visible={visible} />
          )}
        </div>
      )}
    </RevealSection>
  );
}

export function HomeClient({ initialData }: { initialData: HomeData }) {
  const { data, isFetching } = useQuery({ ...homeQuery, initialData });
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const demo = mounted && getDemoRole() !== null;
  const preview = !demo && !data.latest.length && !data.trending.length && !data.best.length;
  const cards = getDemoProductCards(demo ? getDemoProducts() : undefined);
  const rawLatest = demo || preview ? cards : data.latest;
  const rawTrending = demo || preview ? cards : data.trending;
  const rawBest = demo ? [...cards].reverse() : preview ? cards : data.best;
  const { trending, latest, best } = partitionHomeSections(rawTrending, rawLatest, rawBest);
  const loadingProducts = !mounted && !rawLatest.length && isFetching;

  const featuredProducts = [...rawLatest, ...rawTrending]
    .filter((product, index, products): product is ProductCardData & { image: string } =>
      Boolean(product.image) && products.findIndex((item) => item.id === product.id) === index)
    .slice(0, 3);
  const leadProduct = featuredProducts[0];
  const defaultHeroImage =
    leadProduct?.image ??
    demoProducts.find((product) => product.category.slug === "electronics")?.images[0]?.url ??
    "";
  const heroSlides: HeroSlide[] = [
    {
      key: "marketplace",
      image: defaultHeroImage,
      imageAlt: leadProduct ? `${leadProduct.name} from ${leadProduct.store_name}` : "Featured product on Bznesshub",
      eyebrow: preview ? "Preview catalog · sample products" : "India's marketplace for independent sellers",
      title: "Everything you need, from sellers you can trust.",
      description: preview
        ? "Explore sample products from the demo catalog. Sign in to try the full shopping flow."
        : "Every store is verified and every product is reviewed before it goes on sale.",
      captionTitle: leadProduct?.name ?? "Verified independent stores",
      captionMeta: leadProduct
        ? `${leadProduct.store_name} · ${inr(salePrice(leadProduct.price_paise, leadProduct.discount_percent))}`
        : "Curated across India",
    },
    ...featuredProducts.slice(1).map((product): HeroSlide => ({
      key: product.id,
      image: product.image,
      imageAlt: `${product.name} sold by ${product.store_name}`,
      eyebrow: `${product.preview ? "Preview from" : "Featured from"} ${product.store_name}`,
      title: product.name,
      description: `Discover this product and more from ${product.store_name}.`,
      captionTitle: product.store_name,
      captionMeta: inr(salePrice(product.price_paise, product.discount_percent)),
      product,
    })),
  ];
  const categorySlides: HeroSlide[] = [
    {
      key: "category-electronics",
      image: demoProducts.find((product) => product.category.slug === "electronics")?.images[0]?.url ?? "",
      imageAlt: "Electronics products from independent sellers",
      eyebrow: "Explore Electronics",
      title: "Everyday tech, made easy.",
      description: "Discover practical electronics and accessories from independent marketplace sellers.",
      captionTitle: "Electronics",
      captionMeta: "Audio, wearables & accessories",
    },
    {
      key: "category-fashion",
      image: demoProducts.find((product) => product.category.slug === "fashion")?.images[0]?.url ?? "",
      imageAlt: "Fashion products from independent sellers",
      eyebrow: "Explore Fashion",
      title: "Find pieces for your everyday style.",
      description: "Browse clothing and accessories from independent stores.",
      captionTitle: "Fashion",
      captionMeta: "Apparel & everyday essentials",
    },
    {
      key: "category-home",
      image: demoProducts.find((product) => product.category.slug === "home-kitchen")?.images[0]?.url ?? "",
      imageAlt: "Home and kitchen products from independent sellers",
      eyebrow: "Explore Home & Kitchen",
      title: "Make more of your everyday spaces.",
      description: "Explore useful finds for your home, kitchen, and daily routine.",
      captionTitle: "Home & Kitchen",
      captionMeta: "Ceramics, decor & daily utility",
    },
  ];
  for (const slide of categorySlides.filter((item) => item.image)) {
    if (heroSlides.length >= 4) break;
    if (!heroSlides.some((current) => current.image === slide.image)) heroSlides.push(slide);
  }

  const categories = demo
    ? [
      { id: "demo-electronics", name: "Electronics", slug: "electronics" },
      { id: "demo-fashion", name: "Fashion", slug: "fashion" },
      { id: "demo-home", name: "Home & Kitchen", slug: "home-kitchen" },
      { id: "demo-sports", name: "Sports & Fitness", slug: "sports" },
    ]
    : data.categories;

  const getCategoryImage = (slug: string) =>
    demoProducts.find((p) => p.category.slug === slug)?.images[0]?.url ?? "";

  const empty = !rawLatest.length && !loadingProducts;

  return (
    <SiteLayout>
      <HeroCarousel slides={heroSlides} />

      <div className="mx-auto max-w-7xl px-4">
        <RevealSection className="mt-6 sm:mt-8">
          {(visible) => (
            <div role="region" aria-label="Marketplace guarantees" className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  Icon: ShieldCheck,
                  step: "01",
                  title: "Verified sellers",
                  text: "Every store is approved by our team.",
                  badgeClass:
                    "bg-linear-to-b from-[#FF2A42] to-[#D90019] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_18px_-4px_rgba(255,0,30,0.42)]",
                  accentBar: "bg-linear-to-r from-crimson via-[#FF4D62] to-crimson",
                  ringHover: "hover:ring-crimson/35",
                  glowClass: "bg-crimson/[0.08]",
                },
                {
                  Icon: PackageCheck,
                  step: "02",
                  title: "Reviewed products",
                  text: "Listings are checked before going live.",
                  badgeClass:
                    "bg-linear-to-b from-[#2A5186] to-[#1E3C65] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_8px_18px_-4px_rgba(30,60,101,0.45)]",
                  accentBar: "bg-linear-to-r from-royal via-[#3664A3] to-royal",
                  ringHover: "hover:ring-royal/40",
                  glowClass: "bg-royal/[0.08]",
                },
                {
                  Icon: Lock,
                  step: "03",
                  title: "Secure accounts",
                  text: "Your details stay private to you.",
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
                      className={cn(
                        "pointer-events-none absolute inset-x-0 top-0 h-1 origin-left transition-transform duration-300 ease-out group-hover:scale-x-100",
                        accentBar,
                      )}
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

        <RevealSection id="categories" className="mt-12 scroll-mt-28">
          {(visible) => (
            <>
              <div className="mb-5 flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    Featured categories
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Browse curated departments from independent stores.
                  </p>
                </div>
                <Link
                  href="/products"
                  className="shrink-0 rounded-sm text-sm font-semibold text-link hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  All categories
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {categories.map((c, index) => {
                  const categoryImage = getCategoryImage(c.slug);
                  return (
                    <div
                      key={c.id}
                      style={{ "--reveal-delay": `${Math.min(index, 7) * 60}ms` } as CSSProperties}
                      data-visible={visible ? "true" : "false"}
                      className="reveal-fade-up"
                    >
                      <Link
                        href={`/category/${c.slug}`}
                        className="group relative block aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-ink shadow-[var(--shadow-card)] transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:shadow-[var(--shadow-card-hover)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:aspect-[5/4]"
                      >
                        {categoryImage ? (
                          <img
                            src={categoryImage}
                            alt={c.name}
                            loading="lazy"
                            className="size-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.04]"
                          />
                        ) : null}
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-linear-to-t from-[#010313]/92 via-[#1E3C65]/40 to-transparent"
                        />
                        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                          <p className="text-base font-bold tracking-tight text-white sm:text-lg">
                            {c.name}
                          </p>
                          <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blush transition-transform duration-200 group-hover:translate-x-0.5">
                            Browse <ArrowRight className="size-3.5" aria-hidden="true" />
                          </span>
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </RevealSection>

        {empty ? (
          <section className="mt-12">
            <EmptyState
              icon={Store}
              title="The first products are on their way"
              text="Sellers are setting up their stores. Check back soon."
            />
          </section>
        ) : (
          <TrendingShelf products={trending} isLoading={loadingProducts} />
        )}
      </div>

      {!empty ? (
        <>
          <div className="mx-auto max-w-7xl px-4">
            <LatestScroller products={latest} isLoading={loadingProducts} />
          </div>
          <BestSellersBand products={best} isLoading={loadingProducts} />
        </>
      ) : null}
    </SiteLayout>
  );
}
