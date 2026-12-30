"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { MasterProduct } from "@/types";
import { Input } from "@/components/ui/input";

export function ProductMultiPicker({
  allProducts,
  excludeId,
  value,
  onChange,
  max = 10,
  label,
}: {
  allProducts: MasterProduct[];
  excludeId?: string;
  value: string[];
  onChange: (ids: string[]) => void;
  max?: number;
  label: string;
}) {
  const [query, setQuery] = useState("");

  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allProducts
      .filter((p) => p.id !== excludeId && !value.includes(p.id))
      .filter((p) => !q || p.name.toLowerCase().includes(q) || (p.sku?.toLowerCase().includes(q) ?? false))
      .slice(0, 8);
  }, [allProducts, excludeId, value, query]);

  const selected = useMemo(
    () => value.map((id) => allProducts.find((p) => p.id === id)).filter((p): p is MasterProduct => Boolean(p)),
    [value, allProducts],
  );

  const add = (id: string) => {
    if (value.length >= max || value.includes(id)) return;
    onChange([...value, id]);
  };

  const remove = (id: string) => {
    onChange(value.filter((x) => x !== id));
  };

  return (
    <div className="space-y-2 rounded-lg border bg-background p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-secondary">{label}</span>
        <span className="text-[11px] text-muted-foreground">
          {value.length} / {max} selected
        </span>
      </div>

      {selected.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((p) => (
            <span
              key={p.id}
              className="inline-flex items-center gap-1 rounded-full bg-secondary/10 px-2.5 py-1 text-xs font-medium text-secondary"
            >
              {p.name.slice(0, 28)}
              <button
                type="button"
                onClick={() => remove(p.id)}
                className="rounded-full hover:text-destructive"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products to link..."
          className="h-8 pl-8 text-xs"
        />
      </div>

      {candidates.length > 0 ? (
        <div className="flex max-h-36 flex-col gap-1 overflow-y-auto pt-1">
          {candidates.map((p) => (
            <button
              key={p.id}
              type="button"
              disabled={value.length >= max}
              onClick={() => add(p.id)}
              className="flex items-center justify-between rounded-md px-2 py-1 text-left text-xs transition hover:bg-muted disabled:opacity-50"
            >
              <span className="truncate font-medium text-secondary">{p.name}</span>
              <span className="ml-2 shrink-0 text-[11px] text-primary">+ Add</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
