"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Filter, RotateCcw, Search, X } from "lucide-react";
import { categoryService } from "@/services/category.service";
import { productService } from "@/services/product.service";
import { useDebounce } from "@/hooks";
import type { Brand, Category, MasterProduct } from "@/types";
import { ProductCard } from "@/components/customer/ProductCard";
import { EmptyState, PageHeader } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type SortOption = "newest" | "price_asc" | "price_desc" | "rating" | "popular";

const parseSort = (value: string | null): SortOption =>
  value === "popular" || value === "rating" || value === "price_asc" || value === "price_desc"
    ? value
    : "newest";

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-[var(--radius-card)] bg-surface p-2.5 ring-1 ring-border/75 shadow-[var(--shadow-card)]"
        >
          <Skeleton className="aspect-[5/4] w-full rounded-xl" />
          <div className="space-y-2 px-0.5 pt-3 pb-1">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-5 w-24" />
            <Skeleton className="mt-2 h-8.5 w-full rounded-[var(--radius-button)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ProductsCatalogueContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQ = searchParams.get("q") ?? "";
  const urlCategory = searchParams.get("category") ?? "all";
  const urlSort = parseSort(searchParams.get("sort"));

  const syncUrl = (next: { q?: string; category?: string; sort?: SortOption }) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next.q !== undefined) {
      if (next.q.trim()) params.set("q", next.q.trim());
      else params.delete("q");
    }
    if (next.category !== undefined) {
      if (next.category !== "all") params.set("category", next.category);
      else params.delete("category");
    }
    if (next.sort !== undefined) {
      if (next.sort !== "newest") params.set("sort", next.sort);
      else params.delete("sort");
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<MasterProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState(urlQ);
  const [category, setCategory] = useState(urlCategory);
  const [subcategory, setSubcategory] = useState("all");
  const [brand, setBrand] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<SortOption>(urlSort);
  const [page, setPage] = useState(1);

  const debouncedQ = useDebounce(q, 300);
  const debouncedMinPrice = useDebounce(minPrice, 350);
  const debouncedMaxPrice = useDebounce(maxPrice, 350);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialQ = params.get("q");
    const initialCat = params.get("category");
    const initialSub = params.get("subcategory");
    const initialSort = params.get("sort");
    if (initialQ) setQ(initialQ);
    if (initialCat) setCategory(initialCat);
    if (initialSub) setSubcategory(initialSub);
    if (initialSort === "popular" || initialSort === "rating" || initialSort === "price_asc" || initialSort === "price_desc") {
      setSort(initialSort);
    }
    void Promise.all([
      categoryService.listCategories({ includeInactive: false }),
      categoryService.listBrands(),
    ]).then(([cats, brs]) => {
      setCategories(cats);
      setBrands(brs);
    });
  }, []);

  const prevUrlRef = useRef({ q: urlQ, category: urlCategory, sort: urlSort });

  useEffect(() => {
    const prev = prevUrlRef.current;
    if (prev.q === urlQ && prev.category === urlCategory && prev.sort === urlSort) return;
    if (prev.q !== urlQ) setQ(urlQ);
    if (prev.category !== urlCategory) {
      setCategory(urlCategory);
      setSubcategory("all");
    }
    if (prev.sort !== urlSort) setSort(urlSort);
    prevUrlRef.current = { q: urlQ, category: urlCategory, sort: urlSort };
    setPage(1);
  }, [urlQ, urlCategory, urlSort]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void productService
      .list({
        ...(debouncedQ ? { q: debouncedQ } : {}),
        ...(category !== "all" ? { category } : {}),
        ...(subcategory !== "all" ? { subcategory } : {}),
        ...(brand !== "all" ? { brand } : {}),
        ...(debouncedMinPrice ? { minPrice: Number(debouncedMinPrice) } : {}),
        ...(debouncedMaxPrice ? { maxPrice: Number(debouncedMaxPrice) } : {}),
        inStockOnly,
        sort,
        page,
        limit: 9,
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.items);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedQ, category, subcategory, brand, debouncedMinPrice, debouncedMaxPrice, inStockOnly, sort, page]);

  const activeCategoryObj = categories.find((c) => c.slug === category);
  const activeSubcategoryObj = activeCategoryObj?.subcategories.find((s) => s.id === subcategory);
  const activeBrandObj = brands.find((b) => b.id === brand);

  const activeFilters: { key: string; label: string; onClear: () => void }[] = [];
  if (q.trim()) {
    activeFilters.push({ key: "q", label: `Search: "${q.trim()}"`, onClear: () => { setQ(""); setPage(1); syncUrl({ q: "" }); } });
  }
  if (category !== "all") {
    activeFilters.push({
      key: "category",
      label: activeCategoryObj?.name ?? category,
      onClear: () => { setCategory("all"); setSubcategory("all"); setPage(1); syncUrl({ category: "all" }); },
    });
  }
  if (subcategory !== "all" && activeSubcategoryObj) {
    activeFilters.push({
      key: "subcategory",
      label: activeSubcategoryObj.name,
      onClear: () => { setSubcategory("all"); setPage(1); },
    });
  }
  if (brand !== "all" && activeBrandObj) {
    activeFilters.push({
      key: "brand",
      label: activeBrandObj.name,
      onClear: () => { setBrand("all"); setPage(1); },
    });
  }
  if (minPrice || maxPrice) {
    const rangeLabel =
      minPrice && maxPrice ? `₹${minPrice} – ₹${maxPrice}` : minPrice ? `From ₹${minPrice}` : `Up to ₹${maxPrice}`;
    activeFilters.push({
      key: "price",
      label: rangeLabel,
      onClear: () => { setMinPrice(""); setMaxPrice(""); setPage(1); },
    });
  }
  if (inStockOnly) {
    activeFilters.push({
      key: "stock",
      label: "In stock only",
      onClear: () => { setInStockOnly(false); setPage(1); },
    });
  }

  const hasActiveFilters = activeFilters.length > 0;

  const resetFilters = () => {
    setQ("");
    setCategory("all");
    setSubcategory("all");
    setBrand("all");
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    setSort("newest");
    setPage(1);
    router.replace(pathname, { scroll: false });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
      <PageHeader
        title="Product Catalogue"
        description={`${total} verified product${total === 1 ? "" : "s"} available across multi-vendor stores`}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[276px_minmax(0,1fr)] lg:gap-7">
        <aside className="rounded-[var(--radius-card)] bg-surface p-5 ring-1 ring-border/75 shadow-[var(--shadow-card)] lg:sticky lg:top-32 lg:max-h-[calc(100vh-9.5rem)] lg:overflow-y-auto">
          <div className="flex items-center justify-between border-b border-border/70 pb-3.5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-secondary">
              <span className="flex size-7 items-center justify-center rounded-lg bg-crimson/10 text-crimson">
                <Filter className="size-3.5" aria-hidden="true" />
              </span>
              Filters
            </h2>
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasActiveFilters && sort === "newest"}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition-colors",
                hasActiveFilters || sort !== "newest"
                  ? "text-crimson hover:bg-blush/70"
                  : "cursor-not-allowed text-muted-foreground/60",
              )}
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              Reset
            </button>
          </div>

          <div className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-secondary">Category</Label>
              <Select value={category} onValueChange={(v) => { setCategory(v); setSubcategory("all"); setPage(1); syncUrl({ category: v }); }}>
                <SelectTrigger className="bg-surface shadow-none">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.slug}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={category} onValueChange={(v) => { setCategory(v); setSubcategory("all"); setPage(1); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.filter((c) => !c.parentCategory).map((cat) => (
                  <SelectItem key={cat.id} value={cat.slug}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-secondary">Brand</Label>
              <Select value={brand} onValueChange={(v) => { setBrand(v); setPage(1); }}>
                <SelectTrigger className="bg-surface shadow-none">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Brands</SelectItem>
                  {brands.map((b) => (
                    <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-secondary">Price Range (₹)</Label>
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                <Input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  aria-label="Minimum price"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
                  className="bg-surface px-2.5 shadow-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <span className="text-xs text-muted-foreground" aria-hidden="true">
                  –
                </span>
                <Input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  aria-label="Maximum price"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
                  className="bg-surface px-2.5 shadow-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
              </div>
            </div>

            <div className="border-t border-border/70 pt-4">
              <label
                htmlFor="in-stock"
                className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-foreground select-none"
              >
                <Checkbox
                  id="in-stock"
                  checked={inStockOnly}
                  onCheckedChange={(checked) => { setInStockOnly(Boolean(checked)); setPage(1); }}
                />
                <span>In stock only</span>
              </label>
            </div>
          </div>
        </aside>

        <div className="min-w-0 space-y-5">
          <div className="flex flex-col gap-3 rounded-[var(--radius-card)] bg-surface p-3 ring-1 ring-border/75 shadow-[var(--shadow-card)] sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="cat-search"
                type="search"
                aria-label="Search products"
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1); }}
                placeholder="Search products, brands, or keywords..."
                className={cn(
                  "h-10 bg-surface pl-9 shadow-none focus-visible:border-ring/60 focus-visible:ring-2 focus-visible:ring-ring/20 [&::-webkit-search-cancel-button]:hidden",
                  q ? "pr-9" : "pr-3",
                )}
              />
              {q ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => { setQ(""); setPage(1); syncUrl({ q: "" }); }}
                  className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-blush hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:border-l sm:border-border/70 sm:pl-3">
              <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Sort
              </span>
              <Select value={sort} onValueChange={(v) => { const next = v as SortOption; setSort(next); setPage(1); syncUrl({ sort: next }); }}>
                <SelectTrigger className="h-10 w-full border-input bg-surface font-medium text-foreground shadow-none sm:w-44">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="popular">Most popular</SelectItem>
                  <SelectItem value="rating">Highest rated</SelectItem>
                  <SelectItem value="price_asc">Price: Low to High</SelectItem>
                  <SelectItem value="price_desc">Price: High to Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {hasActiveFilters ? (
            <div className="flex flex-wrap items-center gap-2">
              {activeFilters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={f.onClear}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-secondary ring-1 ring-border transition-colors hover:bg-crimson hover:text-white hover:ring-crimson"
                >
                  <span>{f.label}</span>
                  <X className="size-3" aria-hidden="true" />
                </button>
              ))}
              {activeFilters.length > 1 ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="cursor-pointer px-2 py-1 text-xs font-semibold text-crimson hover:underline"
                >
                  Clear all
                </button>
              ) : null}
            </div>
          ) : null}

          {loading ? (
            <ProductGridSkeleton />
          ) : products.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching products"
              description="Try adjusting your category, brand, or price range filters."
              action={<Button onClick={resetFilters}>Clear all filters</Button>}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              {totalPages > 1 ? (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    <ChevronLeft className="size-4" /> Previous
                  </Button>
                  <span className="px-3 text-sm font-medium text-secondary">
                    Page {page} of {totalPages}
                  </span>
                  <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                    Next <ChevronRight className="size-4" />
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
          <ProductGridSkeleton />
        </div>
      }
    >
      <ProductsCatalogueContent />
    </Suspense>
  );
}
