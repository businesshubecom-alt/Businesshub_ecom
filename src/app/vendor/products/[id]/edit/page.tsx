"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { productService } from "@/services/product.service";
import type { MasterProduct } from "@/types";
import { errMsg } from "@/utils/format";
import { LoadingSkeleton } from "@/components/common/States";
import { ProductForm } from "@/components/vendor/product-form/ProductForm";

export default function EditVendorProductPage() {
  const params = useParams<{ id: string }>();
  const [product, setProduct] = useState<MasterProduct | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    let active = true;
    void productService
      .getVendorProductById(params.id)
      .then((doc) => {
        if (active) setProduct(doc);
      })
      .catch((error) => {
        if (active) toast.error(errMsg(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params?.id]);

  if (loading) return <LoadingSkeleton rows={6} />;
  if (!product) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
        Product not found or you do not have permission to edit it.
      </div>
    );
  }

  return <ProductForm initialProduct={product} />;
}
