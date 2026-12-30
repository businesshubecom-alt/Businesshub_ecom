"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { Category } from "@/types";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

export function CategoryTreePicker({
  categories,
  selectedCategoryId,
  selectedSubcategoryId,
  onSelect,
}: {
  categories: Category[];
  selectedCategoryId: string;
  selectedSubcategoryId: string;
  onSelect: (categoryId: string, subcategoryId: string) => void;
}) {
  const [query, setQuery] = useState("");

  const rootCategories = useMemo(
    () => categories.filter((c) => !c.parentCategory && c.isActive !== false),
    [categories],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rootCategories;
    return rootCategories
      .map((cat) => {
        const subs = (cat.subcategories ?? []).filter((s) => s.isActive !== false);
        const catMatches = cat.name.toLowerCase().includes(q);
        const matchingSubs = subs.filter((s) => s.name.toLowerCase().includes(q));
        if (catMatches || matchingSubs.length > 0) {
          return {
            ...cat,
            subcategories: catMatches ? subs : matchingSubs,
          };
        }
        return null;
      })
      .filter((c): c is Category => c !== null);
  }, [rootCategories, query]);

  return (
    <div className="rounded-lg border bg-background">
      <div className="relative border-b p-2">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search category or subcategory..."
          className="h-8 pl-8 text-xs"
        />
      </div>
      <div className="max-h-56 space-y-1 overflow-y-auto p-2">
        {filtered.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">No matching categories</p>
        ) : (
          filtered.map((cat) => {
            const isCatSelected = selectedCategoryId === cat.id && !selectedSubcategoryId;
            const activeSubs = (cat.subcategories ?? []).filter((s) => s.isActive !== false);
            return (
              <div key={cat.id} className="space-y-0.5">
                <label
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium transition hover:bg-muted",
                    selectedCategoryId === cat.id ? "bg-primary/5 text-primary" : "text-secondary",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isCatSelected || selectedCategoryId === cat.id}
                    onChange={() => onSelect(cat.id, "")}
                    className="size-3.5 accent-primary"
                  />
                  <span>{cat.name}</span>
                </label>
                {activeSubs.length > 0 ? (
                  <div className="ml-5 space-y-0.5 border-l pl-2">
                    {activeSubs.map((sub) => {
                      const isSubSelected =
                        selectedCategoryId === cat.id && selectedSubcategoryId === sub.id;
                      return (
                        <label
                          key={sub.id}
                          className={cn(
                            "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-xs transition hover:bg-muted",
                            isSubSelected
                              ? "bg-primary/10 font-semibold text-primary"
                              : "text-muted-foreground",
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={isSubSelected}
                            onChange={() => onSelect(cat.id, isSubSelected ? "" : sub.id)}
                            className="size-3.5 accent-primary"
                          />
                          <span>{sub.name}</span>
                        </label>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
