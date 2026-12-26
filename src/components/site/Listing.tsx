"use client";

import { useState, type FormEvent } from "react";
import { SearchX } from "lucide-react";
import type { ProductCardData } from "@/lib/cards";
import type { ListSearch } from "@/lib/list-search";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "./bits";
import { ProductGrid } from "./ProductCard";

const SORTS = [
  ["newest", "Newest first"],
  ["popular", "Most popular"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
  ["rating", "Top rated"],
] as const;

export function Listing({
  title,
  products,
  search,
  onChange,
  preview = false,
}: {
  title: string;
  products: ProductCardData[];
  search: ListSearch;
  onChange: (next: ListSearch) => void;
  preview?: boolean;
}) {
  const [min, setMin] = useState(search.min?.toString() ?? "");
  const [max, setMax] = useState(search.max?.toString() ?? "");
  const apply = (e: FormEvent) => {
    e.preventDefault();
    const next: ListSearch = {};
    if (search.q) next.q = search.q;
    if (search.sort) next.sort = search.sort;
    if (min !== "" && Number(min) >= 0) next.min = Number(min);
    if (max !== "" && Number(max) >= 0) next.max = Number(max);
    onChange(next);
  };
  const clear = () => {
    setMin("");
    setMax("");
    onChange(search.q ? { q: search.q } : {});
  };
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {preview ? (
        <p role="status" className="mb-5 rounded-xl border border-info/25 bg-info/5 p-3 text-sm text-muted-foreground">
          No live products are available in the public catalog yet. Sample products are shown for preview only.
        </p>
      ) : null}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {products.length} {products.length === 1 ? "product" : "products"}
          </p>
        </div>
        <div className="w-52">
          <Label htmlFor="sort" className="sr-only">
            Sort by
          </Label>
          <Select value={search.sort ?? "newest"} onValueChange={(v) => onChange({ ...search, sort: v })}>
            <SelectTrigger id="sort" aria-label="Sort by">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map(([v, l]) => (
                <SelectItem key={v} value={v}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <form onSubmit={apply} className="h-fit space-y-3 rounded-xl border bg-card p-4 shadow-card">
          <p className="font-semibold">Price (₹)</p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="min">Min</Label>
              <Input id="min" type="number" min={0} value={min} onChange={(e) => setMin(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="max">Max</Label>
              <Input id="max" type="number" min={0} value={max} onChange={(e) => setMax(e.target.value)} />
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" className="flex-1">
              Apply
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={clear}>
              Clear
            </Button>
          </div>
        </form>
        {products.length ? (
          <ProductGrid products={products} />
        ) : (
          <EmptyState icon={SearchX} title="No products found" text="Try a different search or clear the filters." />
        )}
      </div>
    </div>
  );
}
