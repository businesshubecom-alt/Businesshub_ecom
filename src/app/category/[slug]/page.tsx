import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listProductsData } from "@/lib/catalog.server";
import { parseListSearch } from "@/lib/list-search";
import { CategoryClient } from "@/components/pages/CategoryClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await listProductsData({ category: slug });
  if (data.missingCategory) {
    return {
      title: "Category — Bznesshub",
      robots: { index: false },
    };
  }
  const name = data.category?.name ?? "Category";
  return {
    title: `${name} — Bznesshub`,
    description: `Shop ${name} from verified sellers on Bznesshub.`,
    openGraph: {
      title: `${name} — Bznesshub`,
      description: `Shop ${name} from verified sellers on Bznesshub.`,
      type: "website",
    },
    twitter: {
      card: "summary",
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const raw = await searchParams;
  const search = parseListSearch(raw);
  const data = await listProductsData({ ...search, category: slug });
  if (data.missingCategory) notFound();
  return <CategoryClient slug={slug} initialData={data} search={search} />;
}
