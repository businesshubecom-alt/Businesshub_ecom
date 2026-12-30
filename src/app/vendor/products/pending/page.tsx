"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Edit3, Plus } from "lucide-react";
import { toast } from "sonner";
import { productService } from "@/services/product.service";
import type { MasterProduct } from "@/types";
import { errMsg, inr } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";

export default function PendingVendorProductsPage() {
  const [products, setProducts] = useState<MasterProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void productService
      .listVendorProducts({ status: "pending_or_rejected", limit: 100 })
      .then((res) => {
        if (active) setProducts(res.items);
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
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pending & Rejected Products"
        description="Track Admin moderation status and resubmit rejected listings after fixing feedback."
        actions={
          <Button asChild>
            <Link href="/vendor/products/new">
              <Plus className="size-4" /> Add Product
            </Link>
          </Button>
        }
      />

      <DataTable
        loading={loading}
        rows={products}
        rowKey={(p) => p.id}
        emptyTitle="No pending or rejected products"
        columns={[
          {
            header: "Product",
            cell: (p) => (
              <div className="flex items-center gap-3">
                {p.images?.[0] ? (
                  <img src={p.images[0]} alt="" className="size-10 rounded-lg border object-cover" />
                ) : null}
                <div>
                  <p className="font-semibold text-secondary">{p.name}</p>
                  <p className="text-xs text-muted-foreground">SKU: {p.sku || p.offers[0]?.sku || "—"}</p>
                </div>
              </div>
            ),
          },
          { header: "Category", cell: (p) => p.categoryName },
          {
            header: "Price",
            cell: (p) => inr(p.pricing?.sellingPricePaise ?? p.offers[0]?.pricePaise ?? 0),
          },
          {
            header: "Status",
            cell: (p) => <StatusBadge status={p.status ?? p.approvalStatus} />,
          },
          {
            header: "Rejection Reason",
            cell: (p) => (
              <span className="text-xs text-destructive">{p.rejectionReason || "—"}</span>
            ),
          },
          {
            header: "Actions",
            className: "text-right",
            cell: (p) => (
              <Button asChild size="sm" variant="outline">
                <Link href={`/vendor/products/${p.id}/edit`}>
                  <Edit3 className="size-3.5" /> Edit / Resubmit
                </Link>
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}
