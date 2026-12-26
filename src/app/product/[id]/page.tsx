import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductData } from "@/lib/catalog.server";
import { demoProducts } from "@/lib/demo-data";
import { ProductClient } from "@/components/pages/ProductClient";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function resolveProductMeta(id: string) {
  if (!UUID.test(id)) return null;
  const demoProduct = demoProducts.find((item) => item.id === id && item.status === "approved" && item.is_active);
  if (demoProduct) {
    return {
      name: demoProduct.name,
      description: demoProduct.description.slice(0, 150),
      image: demoProduct.images[0]?.url ?? null,
    };
  }
  const product = await getProductData(id);
  if (!product) return null;
  return {
    name: product.name,
    description: product.description.slice(0, 150),
    image: product.images[0] ?? null,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const meta = await resolveProductMeta(id);
  if (!meta) {
    return {
      title: "Product — Bznesshub",
      robots: { index: false },
    };
  }
  const description = meta.description || `Buy ${meta.name} on Bznesshub.`;
  return {
    title: `${meta.name} — Bznesshub`,
    description,
    openGraph: {
      title: `${meta.name} — Bznesshub`,
      description,
      ...(meta.image ? { images: [{ url: meta.image }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      ...(meta.image ? { images: [meta.image] } : {}),
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const demoProduct = demoProducts.find((item) => item.id === id && item.status === "approved" && item.is_active);
  const fetched = await getProductData(id);
  if (!fetched && !demoProduct) notFound();
  return <ProductClient id={id} initialProduct={fetched} />;
}
