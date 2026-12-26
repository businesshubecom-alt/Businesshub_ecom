"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { buildSearchQueryString, listQuery, type ListSearch } from "@/lib/list-search";
import type { ProductCardData } from "@/lib/cards";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Listing } from "@/components/site/Listing";
import { getDemoRole } from "@/lib/demo-session";
import { getDemoProductCards, getDemoProducts } from "@/lib/demo-products";

export type ProductsData = {
  products: ProductCardData[];
  category: { id: string; name: string; slug: string } | null;
  missingCategory: boolean;
};

export function ProductsClient({
  initialData,
  search,
}: {
  initialData: ProductsData;
  search: ListSearch;
}) {
  const router = useRouter();
  const { data } = useQuery({ ...listQuery(search), initialData });
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const demo = mounted && getDemoRole() !== null;
  const preview =
    !demo &&
    data.products.length === 0 &&
    !search.q &&
    search.min === undefined &&
    search.max === undefined;
  const products = demo || preview ? getDemoProductCards(demo ? getDemoProducts() : undefined) : data.products;
  let filtered = products;
  if (search.q) filtered = filtered.filter((p) => p.name.toLowerCase().includes(search.q?.toLowerCase() ?? ""));
  if (search.min !== undefined) filtered = filtered.filter((p) => p.price_paise / 100 >= search.min!);
  if (search.max !== undefined) filtered = filtered.filter((p) => p.price_paise / 100 <= search.max!);

  return (
    <SiteLayout>
      <Listing
        key={JSON.stringify(search)}
        title={search.q ? `Results for "${search.q}"` : "All products"}
        products={filtered}
        search={search}
        preview={preview}
        onChange={(next) => router.push(`/products${buildSearchQueryString(next)}`)}
      />
    </SiteLayout>
  );
}
