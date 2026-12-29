"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useAuth } from "@/hooks";
import { productService } from "@/services/product.service";
import type { MasterProduct } from "@/types";
import { ProductCard } from "@/components/customer/ProductCard";
import { EmptyState, LoadingSkeleton, PageHeader } from "@/components/common/States";
import { Button } from "@/components/ui/button";

export default function WishlistPage() {
  const { wishlistIds } = useAuth();
  const [products, setProducts] = useState<MasterProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void productService.list({ limit: 50 }).then((res) => {
      setProducts(res.items.filter((p) => wishlistIds.includes(p.id)));
      setLoading(false);
    });
  }, [wishlistIds]);

  return (
    <div>
      <PageHeader title="My Wishlist" description="Saved multi-vendor products" />
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : products.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Tap the heart icon on any product to save it here."
          action={<Button asChild><Link href="/products">Browse Products</Link></Button>}
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
