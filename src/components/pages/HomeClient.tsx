"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, PackageOpen, ShieldCheck, Store, Truck } from "lucide-react";
import { demoProducts } from "@/lib/demo-data";
import { homeQuery } from "@/lib/list-search";
import type { ProductCardData } from "@/lib/cards";
import { SiteLayout } from "@/components/site/SiteLayout";
import { ProductGrid } from "@/components/site/ProductCard";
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
  eyebrow: string;
  title: string;
  description: string;
  product?: ProductCardData;
};

function Shelf({ title, products }: { title: string; products: ProductCardData[] }) {
  if (!products.length) return null;
  return (
    <section className="mt-12">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        <Link href="/products" className="text-sm font-medium text-info hover:underline">
          View all
        </Link>
      </div>
      <ProductGrid products={products} />
    </section>
  );
}

function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const activeSlide = slides[activeIndex] ?? slides[0]!;

  useEffect(() => {
    if (hovered || slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [hovered, slides.length]);

  const showPrevious = () => setActiveIndex((index) => (index - 1 + slides.length) % slides.length);
  const showNext = () => setActiveIndex((index) => (index + 1) % slides.length);

  return (
    <section
      aria-label="Featured marketplace highlights"
      aria-roledescription="carousel"
      className="relative isolate overflow-hidden bg-primary text-primary-foreground"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {slides.map((slide, index) => (
        <div
          key={slide.key}
          aria-hidden={index !== activeIndex}
          className={`absolute inset-0 -z-10 transition-opacity duration-700 ${index === activeIndex ? "opacity-100" : "pointer-events-none opacity-0"}`}
        >
          <img
            src={slide.image}
            alt=""
            fetchPriority={index === activeIndex ? "high" : "auto"}
            className="size-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-linear-to-r from-primary/55 via-primary/25 to-transparent" />
        </div>
      ))}
      <div className="relative mx-auto flex h-[calc(100dvh-9.25rem)] min-h-[420px] max-h-[560px] max-w-7xl items-center px-4 py-8 md:h-[calc(100dvh-6.25rem)] md:min-h-[480px] md:max-h-[760px] md:py-12">
        <div className="relative z-10 max-w-2xl pb-12 md:w-[45%]">
          <p className="text-sm font-semibold tracking-wide text-brand uppercase">{activeSlide.eyebrow}</p>
          <h1 className="mt-3 max-w-xl text-4xl font-extrabold tracking-tight md:text-5xl">
            {activeSlide.title}
          </h1>
          <p className="mt-4 max-w-md text-primary-foreground/80">{activeSlide.description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="bg-brand text-brand-foreground hover:bg-brand/90">
              {activeSlide.product ? (
                <Link href={`/product/${activeSlide.product.id}`}>View product</Link>
              ) : (
                <Link href="/products">Shop now</Link>
              )}
            </Button>
          </div>
        </div>
        {slides.length > 1 ? (
          <div className="absolute right-4 bottom-5 flex items-center gap-2 md:right-8">
            <button
              type="button"
              onClick={showPrevious}
              aria-label="Previous slide"
              className="flex size-9 items-center justify-center rounded-full border border-white/30 bg-primary/40 text-primary-foreground backdrop-blur transition hover:bg-primary/70"
            >
              <ArrowLeft className="size-4" />
            </button>
            <div className="flex items-center gap-1.5" role="group" aria-label="Choose a slide">
              {slides.map((slide, index) => (
                <button
                  key={slide.key}
                  type="button"
                  aria-label={`Show slide ${index + 1}`}
                  aria-current={index === activeIndex}
                  onClick={() => setActiveIndex(index)}
                  className={`h-2 rounded-full transition-all ${index === activeIndex ? "w-6 bg-brand" : "w-2 bg-white/70 hover:bg-white"}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={showNext}
              aria-label="Next slide"
              className="flex size-9 items-center justify-center rounded-full border border-white/30 bg-primary/40 text-primary-foreground backdrop-blur transition hover:bg-primary/70"
            >
              <ArrowRight className="size-4" />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function HomeClient({ initialData }: { initialData: HomeData }) {
  const { data } = useQuery({ ...homeQuery, initialData });
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const demo = mounted && getDemoRole() !== null;
  const preview = !demo && !data.latest.length && !data.trending.length && !data.best.length;
  const cards = getDemoProductCards(demo ? getDemoProducts() : undefined);
  const latest = demo || preview ? cards : data.latest;
  const trending = demo || preview ? cards : data.trending;
  const best = demo ? [...cards].reverse() : preview ? cards : data.best;
  const featuredProducts = [...latest, ...trending]
    .filter((product, index, products): product is ProductCardData & { image: string } =>
      Boolean(product.image) && products.findIndex((item) => item.id === product.id) === index)
    .slice(0, 3);
  const defaultHeroImage = featuredProducts[0]?.image
    ?? demoProducts.find((product) => product.category.slug === "electronics")?.images[0]?.url
    ?? "";
  const heroSlides: HeroSlide[] = [
    {
      key: "marketplace",
      image: defaultHeroImage,
      eyebrow: preview ? "Preview catalog - sample products" : "India's marketplace for independent sellers",
      title: "Everything you need, from sellers you can trust.",
      description: preview
        ? "Explore sample products from the demo catalog. Sign in to try the shopping flow."
        : "Every store is verified and every product is reviewed before it goes on sale.",
    },
    ...featuredProducts.slice(1).map((product): HeroSlide => ({
      key: product.id,
      image: product.image,
      eyebrow: `${product.preview ? "Preview from" : "Featured from"} ${product.store_name}`,
      title: product.name,
      description: `Discover this product and more from ${product.store_name}.`,
      product,
    })),
  ];
  const categorySlides: HeroSlide[] = [
    {
      key: "category-electronics",
      image: demoProducts.find((product) => product.category.slug === "electronics")?.images[0]?.url ?? "",
      eyebrow: "Explore Electronics",
      title: "Everyday tech, made easy.",
      description: "Discover practical electronics and accessories from independent marketplace sellers.",
    },
    {
      key: "category-fashion",
      image: demoProducts.find((product) => product.category.slug === "fashion")?.images[0]?.url ?? "",
      eyebrow: "Explore Fashion",
      title: "Find pieces for your everyday style.",
      description: "Browse clothing and accessories from independent stores.",
    },
    {
      key: "category-home",
      image: demoProducts.find((product) => product.category.slug === "home-kitchen")?.images[0]?.url ?? "",
      eyebrow: "Explore Home & Kitchen",
      title: "Make more of your everyday spaces.",
      description: "Explore useful finds for your home, kitchen, and daily routine.",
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
  const empty = !latest.length;

  return (
    <SiteLayout>
      <HeroCarousel slides={heroSlides} />

      <div className="mx-auto max-w-7xl px-4">
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            { Icon: ShieldCheck, title: "Verified sellers", text: "Every store is approved by our team." },
            { Icon: PackageOpen, title: "Reviewed products", text: "Listings are checked before going live." },
            { Icon: Truck, title: "Secure accounts", text: "Your details stay private to you." },
          ].map(({ Icon, title, text }) => (
            <div key={title} className="flex items-center gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-card">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                <Icon className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="font-semibold">{title}</p>
                <p className="text-sm text-muted-foreground">{text}</p>
              </div>
            </div>
          ))}
        </div>

        <section className="mt-12">
          <h2 className="mb-4 text-xl font-bold tracking-tight">Featured categories</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/category/${c.slug}`}
                className="rounded-xl border bg-linear-to-br from-accent to-background p-5 font-semibold shadow-card transition hover:-translate-y-0.5 hover:border-primary/40"
              >
                {c.name}
                <span className="mt-1 block text-xs font-normal text-muted-foreground">Browse →</span>
              </Link>
            ))}
          </div>
        </section>

        {preview ? (
          <section className="mt-12">
            <Shelf title="Preview products" products={cards} />
          </section>
        ) : empty ? (
          <section className="mt-12">
            <EmptyState
              icon={Store}
              title="The first products are on their way"
              text="Sellers are setting up their stores. Check back soon."
            />
          </section>
        ) : (
          <>
            <Shelf title="Trending products" products={trending} />
            <Shelf title="Latest products" products={latest} />
            <Shelf title="Best sellers" products={best} />
          </>
        )}
      </div>
    </SiteLayout>
  );
}
