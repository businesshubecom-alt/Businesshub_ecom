"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Edit3, Eye, Plus, Power, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useDebounce } from "@/hooks";
import { categoryService } from "@/services/category.service";
import { productService } from "@/services/product.service";
import type { Category, MasterProduct } from "@/types";
import { errMsg, inr } from "@/utils/format";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function VendorManageProductsPage() {
  const [products, setProducts] = useState<MasterProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const debouncedSearch = useDebounce(search, 250);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, cats] = await Promise.all([
        productService.listVendorProducts({
          ...(debouncedSearch ? { q: debouncedSearch } : {}),
          ...(categoryFilter !== "all" ? { categoryId: categoryFilter } : {}),
          ...(statusFilter !== "all" ? { status: statusFilter } : {}),
          ...(stockFilter !== "all" ? { stockStatus: stockFilter } : {}),
          sort,
          page,
          limit: 15,
        }),
        categoryService.listCategories({ includeInactive: false }),
      ]);
      setProducts(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
      setCategories(cats.filter((c) => !c.parentCategory));
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, categoryFilter, statusFilter, stockFilter, sort, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleToggle = async (p: MasterProduct) => {
    try {
      await productService.toggleVendorProduct(p.id, p.isEnabled === false);
      toast.success(p.isEnabled === false ? "Product activated" : "Product deactivated");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      await productService.duplicateVendorProduct(id);
      toast.success("Product duplicated as draft");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await productService.remove(id);
      toast.success("Product deleted");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Products"
        description={`${total} product(s) in your vendor catalog`}
        actions={
          <Button asChild>
            <Link href="/vendor/products/new">
              <Plus className="size-4" /> Add Product
            </Link>
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by product name or SKU..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="pl-9"
          />
        </div>
        <Select
          value={categoryFilter}
          onValueChange={(v) => {
            setPage(1);
            setCategoryFilter(v);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={statusFilter}
          onValueChange={(v) => {
            setPage(1);
            setStatusFilter(v);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={stockFilter}
          onValueChange={(v) => {
            setPage(1);
            setStockFilter(v);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="All Stock" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Stock</SelectItem>
            <SelectItem value="in_stock">In Stock</SelectItem>
            <SelectItem value="low_stock">Low Stock</SelectItem>
            <SelectItem value="out_of_stock">Out of Stock</SelectItem>
            <SelectItem value="preorder">Pre-order</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-end gap-2">
        <span className="text-xs text-muted-foreground">Sort by:</span>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="h-8 w-40 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest First</SelectItem>
            <SelectItem value="name_asc">Name (A–Z)</SelectItem>
            <SelectItem value="price_asc">Price (Low–High)</SelectItem>
            <SelectItem value="price_desc">Price (High–Low)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        loading={loading}
        rows={products}
        rowKey={(p) => p.id}
        emptyTitle="No products found"
        columns={[
          {
            header: "Product",
            cell: (p) => (
              <div className="flex items-center gap-3">
                {p.images?.[0] ? (
                  <img
                    src={p.images[0]}
                    alt=""
                    className="size-11 shrink-0 rounded-lg border object-cover"
                  />
                ) : (
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-lg border bg-muted text-xs font-bold text-muted-foreground">
                    IMG
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate font-semibold text-secondary">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    SKU: {p.sku || p.offers[0]?.sku || "—"}
                  </p>
                </div>
              </div>
            ),
          },
          {
            header: "Category",
            cell: (p) => (
              <span className="text-xs">
                {p.categoryName}
                {p.subcategoryName ? (
                  <span className="block text-muted-foreground">{p.subcategoryName}</span>
                ) : null}
              </span>
            ),
          },
          {
            header: "Selling Price",
            cell: (p) =>
              inr(p.pricing?.sellingPricePaise ?? p.offers[0]?.pricePaise ?? 0),
          },
          {
            header: "Stock",
            cell: (p) => {
              const qty = p.inventory?.quantity ?? p.offers[0]?.stock ?? 0;
              const low = qty > 0 && qty <= (p.inventory?.lowStockThreshold ?? 5);
              return (
                <div className="text-xs">
                  <span className={qty <= 0 ? "font-semibold text-destructive" : "font-medium"}>
                    {qty}
                  </span>
                  {low ? (
                    <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                      Low
                    </span>
                  ) : null}
                </div>
              );
            },
          },
          {
            header: "Status",
            cell: (p) => <StatusBadge status={p.status ?? p.approvalStatus} />,
          },
          {
            header: "Created",
            cell: (p) => (
              <span className="text-xs text-muted-foreground">
                {p.createdAt ? new Date(p.createdAt).toLocaleDateString("en-IN") : "—"}
              </span>
            ),
          },
          {
            header: "Actions",
            className: "text-right",
            cell: (p) => (
              <div className="inline-flex items-center gap-1">
                <Button asChild size="icon" variant="ghost" className="size-8" title="View">
                  <Link href={`/product/${p.id}`} target="_blank">
                    <Eye className="size-3.5" />
                  </Link>
                </Button>
                <Button asChild size="icon" variant="outline" className="size-8" title="Edit">
                  <Link href={`/vendor/products/${p.id}/edit`}>
                    <Edit3 className="size-3.5" />
                  </Link>
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  title="Duplicate"
                  onClick={() => void handleDuplicate(p.id)}
                >
                  <Copy className="size-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  title={p.isEnabled === false ? "Activate" : "Deactivate"}
                  onClick={() => void handleToggle(p)}
                >
                  <Power
                    className={`size-3.5 ${
                      p.isEnabled === false ? "text-muted-foreground" : "text-emerald-600"
                    }`}
                  />
                </Button>
                <ConfirmDialog
                  title="Delete product?"
                  description="This permanently removes this product and its vendor offer."
                  onConfirm={() => void handleDelete(p.id)}
                >
                  <Button size="icon" variant="destructive" className="size-8" title="Delete">
                    <Trash2 className="size-3.5" />
                  </Button>
                </ConfirmDialog>
              </div>
            ),
          },
        ]}
      />

      {totalPages > 1 ? (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
