import type { Metadata } from "next";
import { listProductsData } from "@/lib/catalog.server";
import { parseListSearch } from "@/lib/list-search";
import { ProductsClient } from "@/components/pages/ProductsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All products — Bznesshub",
  description: "Search and filter every product on Bznesshub by price, popularity and rating.",
  openGraph: {
    title: "All products — Bznesshub",
    description: "Search and filter every product on Bznesshub by price, popularity and rating.",
    type: "website",
  },
  twitter: {
    card: "summary",
  },
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const search = parseListSearch(raw);
  const data = await listProductsData(search);
  return <ProductsClient initialData={data} search={search} />;
}
