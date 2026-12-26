import type { Metadata } from "next";
import { getHomeData } from "@/lib/catalog.server";
import { HomeClient } from "@/components/pages/HomeClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bznesshub — Shop from trusted independent sellers",
  description: "Discover products from independent sellers across India, or open your own store on Bznesshub.",
  openGraph: {
    title: "Bznesshub — Shop from trusted independent sellers",
    description: "Discover products from independent sellers across India, or open your own store on Bznesshub.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default async function HomePage() {
  const data = await getHomeData();
  return <HomeClient initialData={data} />;
}
