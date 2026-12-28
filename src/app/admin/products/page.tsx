"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { adminService } from "@/services/admin.service";
import { categoryService } from "@/services/category.service";
import type { Brand, Category, MasterProduct } from "@/types";
import { inr } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<MasterProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [newBrand, setNewBrand] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [prods, cats, brs] = await Promise.all([
      adminService.listAllProducts(),
      categoryService.listCategories(),
      categoryService.listBrands(),
    ]);
    setProducts(prods);
    setCategories(cats);
    setBrands(brs);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const moderate = async (id: string, status: "approved" | "rejected") => {
    await adminService.moderateProduct(id, status);
    toast.success(`Product & vendor offers ${status}`);
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Product, Category & Offer Moderation" description="Approve master products, moderate vendor offers, and manage categories & brands" />

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border bg-card p-5 shadow-card">
          <h2 className="font-bold text-secondary">Categories ({categories.length})</h2>
          <div className="mt-3 flex gap-2">
            <Input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="New category name" />
            <Button
              size="sm"
              onClick={async () => {
                if (!newCategory.trim()) return;
                await categoryService.createCategory(newCategory);
                setNewCategory("");
                toast.success("Category created");
                await load();
              }}
            >
              <Plus className="size-4" /> Add
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <span key={c.id} className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-secondary">
                {c.name}
              </span>
            ))}
          </div>
        </section>

        <section className="rounded-xl border bg-card p-5 shadow-card">
          <h2 className="font-bold text-secondary">Brands ({brands.length})</h2>
          <div className="mt-3 flex gap-2">
            <Input value={newBrand} onChange={(e) => setNewBrand(e.target.value)} placeholder="New brand name" />
            <Button
              size="sm"
              onClick={async () => {
                if (!newBrand.trim()) return;
                await categoryService.createBrand(newBrand);
                setNewBrand("");
                toast.success("Brand created");
                await load();
              }}
            >
              <Plus className="size-4" /> Add
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {brands.map((b) => (
              <span key={b.id} className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-secondary">
                {b.name}
              </span>
            ))}
          </div>
        </section>
      </div>

      <DataTable<MasterProduct>
        rows={products}
        rowKey={(p) => p.id}
        loading={loading}
        columns={[
          {
            header: "Master Product",
            cell: (p) => (
              <div>
                <p className="font-semibold text-secondary">{p.name}</p>
                <p className="text-xs text-muted-foreground">{p.categoryName} · {p.brandName}</p>
              </div>
            ),
          },
          {
            header: "Vendor Offers",
            cell: (p) => (
              <div className="text-xs">
                {p.offers.map((o) => (
                  <p key={o.id}>
                    {o.vendorName}: {inr(o.pricePaise)} ({o.stock} stock)
                  </p>
                ))}
              </div>
            ),
          },
          { header: "Status", cell: (p) => <StatusBadge status={p.approvalStatus} /> },
          {
            header: "Actions",
            cell: (p) => (
              <div className="flex gap-1.5">
                {p.approvalStatus !== "approved" ? (
                  <Button size="sm" onClick={() => void moderate(p.id, "approved")}>Approve</Button>
                ) : null}
                {p.approvalStatus !== "rejected" ? (
                  <Button size="sm" variant="destructive" onClick={() => void moderate(p.id, "rejected")}>Reject</Button>
                ) : null}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
