"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { useMe } from "@/lib/auth";
import { Container, SiteLayout } from "@/components/site/SiteLayout";
import { ProductGrid } from "@/components/site/ProductCard";
import { EmptyState, PageTitle } from "@/components/site/bits";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getDemoWishlist } from "@/lib/shop";
import { getDemoProducts } from "@/lib/demo-products";

export function WishlistClient() {
  const { data: me } = useMe();
  const { data, isLoading } = useQuery({
    queryKey: ["wishlist", me?.wishlistId],
    enabled: !!me?.wishlistId,
    queryFn: async () => {
      const hasSaved =
        typeof window !== "undefined" && window.sessionStorage.getItem("bznesshub_demo_wishlist") !== null;
      const ids = getDemoWishlist();
      const products = getDemoProducts().filter((product) => product.status === "approved" && product.is_active);
      const picked = hasSaved
        ? products.filter((p) => ids.includes(p.id))
        : products.slice(1, 3);
      return picked.map((p) => ({
        id: p.id,
        name: p.name,
        price_paise: p.price_paise,
        discount_percent: p.discount_percent,
        stock: p.stock,
        rating_avg: p.rating_avg,
        rating_count: p.rating_count,
        store_name: p.seller.store_name,
        image: p.images[0]?.url ?? null,
      }));
    },
  });

  return (
    <SiteLayout>
      <Container>
        <PageTitle title="Your wishlist" />
        {isLoading || !data ? (
          <Skeleton className="h-48 w-full" />
        ) : data.length ? (
          <ProductGrid products={data} />
        ) : (
          <EmptyState icon={Heart} title="Nothing saved yet" text="Tap the heart on any product to save it for later.">
            <Button asChild>
              <Link href="/products">Browse products</Link>
            </Button>
          </EmptyState>
        )}
      </Container>
    </SiteLayout>
  );
}
