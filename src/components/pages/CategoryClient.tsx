"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { buildSearchQueryString, listQuery, type ListSearch } from "@/lib/list-search";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Listing } from "@/components/site/Listing";
import { getDemoRole } from "@/lib/demo-session";
import { getDemoProductCards, getDemoProducts } from "@/lib/demo-products";
import type { ProductsData } from "./ProductsClient";

export function CategoryClient({
  slug,
  initialData,
  search,
}: {
  slug: string;
  initialData: ProductsData;
  search: ListSearch;
}) {
  const router = useRouter();
  const { data } = useQuery({ ...listQuery({ ...search, category: slug }), initialData });
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const demo = mounted && getDemoRole() !== null;
  const preview =
    !demo &&
    data.products.length === 0 &&
    !search.q &&
    search.min === undefined &&
    search.max === undefined;
  const products = demo
    ? getDemoProductCards(getDemoProducts(), slug)
    : preview
      ? getDemoProductCards(undefined, slug)
      : data.products;

  return (
    <SiteLayout>
      <Listing
        key={slug + JSON.stringify(search)}
        title={data.category?.name ?? "Category"}
        products={products}
        search={search}
        preview={preview}
        onChange={(next) => router.push(`/category/${slug}${buildSearchQueryString(next)}`)}
      />
    </SiteLayout>
  );
}
