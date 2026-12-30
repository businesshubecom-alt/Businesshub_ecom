"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface VariantDraft {
  id: string;
  sku: string;
  label: string;
  color: string;
  size: string;
  mrpRupees: number;
  priceRupees: number;
  stock: number;
  imageUrl?: string;
}

export function VariantBuilder({
  baseSku,
  defaultMrp,
  defaultPrice,
  value,
  onChange,
}: {
  baseSku: string;
  defaultMrp: number;
  defaultPrice: number;
  value: VariantDraft[];
  onChange: (next: VariantDraft[]) => void;
}) {
  const addVariant = () => {
    const idx = value.length + 1;
    onChange([
      ...value,
      {
        id: `var-${Date.now()}-${idx}`,
        sku: `${baseSku || "SKU"}-V${idx}`,
        label: `Variant ${idx}`,
        color: "",
        size: "",
        mrpRupees: defaultMrp || defaultPrice || 999,
        priceRupees: defaultPrice || 999,
        stock: 10,
      },
    ]);
  };

  const update = (id: string, patch: Partial<VariantDraft>) => {
    onChange(value.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  };

  const remove = (id: string) => {
    onChange(value.filter((v) => v.id !== id));
  };

  const skuCounts = new Map<string, number>();
  for (const v of value) {
    const k = v.sku.trim().toUpperCase();
    skuCounts.set(k, (skuCounts.get(k) ?? 0) + 1);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Configurable products allow customers to pick options (e.g., Size S/M/L, Colour, RAM/Storage).
        </p>
        <Button type="button" size="sm" variant="outline" onClick={addVariant}>
          <Plus className="size-3.5" /> Add Product Details / Variant
        </Button>
      </div>

      {value.length > 0 ? (
        <div className="space-y-2.5">
          {value.map((v) => {
            const isDup = (skuCounts.get(v.sku.trim().toUpperCase()) ?? 0) > 1;
            return (
              <div
                key={v.id}
                className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-6"
              >
                <div className="space-y-1">
                  <Label className="text-[11px]">Label</Label>
                  <Input
                    value={v.label}
                    onChange={(e) => update(v.id, { label: e.target.value })}
                    placeholder="Red / L"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Colour / Option</Label>
                  <Input
                    value={v.color}
                    onChange={(e) => update(v.id, { color: e.target.value })}
                    placeholder="Black"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Size / Storage</Label>
                  <Input
                    value={v.size}
                    onChange={(e) => update(v.id, { size: e.target.value })}
                    placeholder="XL / 128GB"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Variant SKU</Label>
                  <Input
                    value={v.sku}
                    onChange={(e) => update(v.id, { sku: e.target.value.toUpperCase() })}
                    className={`h-8 text-xs ${isDup ? "border-destructive" : ""}`}
                  />
                  {isDup ? <p className="text-[10px] text-destructive">Duplicate SKU</p> : null}
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Price (₹)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={v.priceRupees}
                    onChange={(e) => update(v.id, { priceRupees: Number(e.target.value) })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex-1 space-y-1">
                    <Label className="text-[11px]">Stock</Label>
                    <Input
                      type="number"
                      value={v.stock}
                      onChange={(e) => update(v.id, { stock: Number(e.target.value) })}
                      className="h-8 text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="destructive"
                    className="size-8 shrink-0"
                    onClick={() => remove(v.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
