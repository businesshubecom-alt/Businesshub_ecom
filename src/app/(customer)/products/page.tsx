"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Filter, Search } from "lucide-react";
import { categoryService } from "@/services/category.service";
import { productService } from "@/services/product.service";
import { useDebounce } from "@/hooks";
import type { Brand, Category, MasterProduct } from "@/types";
import { ProductCard } from "@/components/customer/ProductCard";
import { EmptyState, LoadingSkeleton, PageHeader } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function ProductsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<MasterProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [subcategory, setSubcategory] = useState("all");
  const [brand, setBrand] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<"newest" | "price_asc" | "price_desc" | "rating" | "popular">("newest");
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
        limit: 8,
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
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <PageHeader
        title="Product Catalogue"
        description={`${total} verified product${total === 1 ? "" : "s"} available across multi-vendor stores`}
        actions={
          <Select value={sort} onValueChange={(v) => { setSort(v as typeof sort); setPage(1); }}>
            <SelectTrigger className="w-48">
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
        }
      />

      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="h-fit space-y-5 rounded-xl border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-secondary">
              <Filter className="size-4 text-primary" /> Filters
            </h2>
            <button type="button" onClick={resetFilters} className="text-xs font-medium text-primary hover:underline">
              Reset
            </button>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cat-search">Search</Label>
            <div className="relative">
              <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
              <Input
                id="cat-search"
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1); }}
                placeholder="Keyword..."
                className="pl-8"
              />
            </div>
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

          {activeCategoryObj && activeCategoryObj.subcategories.length > 0 ? (
            <div className="space-y-1.5">
              <Label>Subcategory</Label>
              <Select value={subcategory} onValueChange={(v) => { setSubcategory(v); setPage(1); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Subcategories</SelectItem>
                  {activeCategoryObj.subcategories.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label>Brand</Label>
            <Select value={brand} onValueChange={(v) => { setBrand(v); setPage(1); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Brands</SelectItem>
                {brands.map((b) => (
                  <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Price Range (₹)</Label>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                min="0"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
              />
              <Input
                type="number"
                min="0"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Checkbox
              id="in-stock"
              checked={inStockOnly}
              onCheckedChange={(checked) => { setInStockOnly(Boolean(checked)); setPage(1); }}
            />
            <Label htmlFor="in-stock" className="text-sm font-normal">
              In stock only
            </Label>
          </div>
        </aside>

        <div>
          {loading ? (
            <LoadingSkeleton rows={6} />
          ) : products.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching products"
              description="Try adjusting your category, brand, or price range filters."
              action={<Button onClick={resetFilters}>Clear all filters</Button>}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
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
