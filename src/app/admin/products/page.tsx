"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Edit3, Plus, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { adminService } from "@/services/admin.service";
import { categoryService } from "@/services/category.service";
import { productService } from "@/services/product.service";
import type { Brand, Category, MasterProduct, ProductSettings } from "@/types";
import { errMsg, inr } from "@/utils/format";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<MasterProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [settings, setSettings] = useState<ProductSettings | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [newBrand, setNewBrand] = useState("");
  const [loading, setLoading] = useState(true);

  const [rejectTarget, setRejectTarget] = useState<MasterProduct | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [prods, cats, brs, cfg] = await Promise.all([
        adminService.listAllProducts(),
        categoryService.listCategories(),
        categoryService.listBrands(),
        productService.getSettings(),
      ]);
      setProducts(prods);
      setCategories(cats);
      setBrands(brs);
      setSettings(cfg);
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const approve = async (id: string) => {
    try {
      await productService.adminApproveProduct(id);
      toast.success("Product approved and vendor notified");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 3) {
      toast.error("Please provide a rejection reason.");
      return;
    }
    try {
      await productService.adminRejectProduct(rejectTarget.id, rejectReason.trim());
      toast.success("Product rejected and vendor notified");
      setRejectTarget(null);
      setRejectReason("");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const saveSettings = async () => {
    if (!settings) return;
    try {
      await productService.updateSettings(settings);
      toast.success("Tax & commission settings updated");
      setSettingsOpen(false);
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Product, Category & Offer Moderation"
        description="Add/edit products, approve/reject submissions with audit history, and configure GST & commission rates."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => setSettingsOpen(true)}>
              <Settings2 className="size-4" /> Tax & Commission Settings
            </Button>
            <Button asChild>
              <Link href="/admin/products/new">
                <Plus className="size-4" /> Add Product
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border bg-card p-5 shadow-card">
          <h2 className="font-bold text-secondary">Categories ({categories.length})</h2>
          <div className="mt-3 flex gap-2">
            <Input
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="New category name"
            />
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
              <span
                key={c.id}
                className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-secondary"
              >
                {c.name}
              </span>
            ))}
          </div>
        </section>

        <section className="rounded-xl border bg-card p-5 shadow-card">
          <h2 className="font-bold text-secondary">Brands ({brands.length})</h2>
          <div className="mt-3 flex gap-2">
            <Input
              value={newBrand}
              onChange={(e) => setNewBrand(e.target.value)}
              placeholder="New brand name"
            />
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
              <span
                key={b.id}
                className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-secondary"
              >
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
              <div className="flex items-center gap-3">
                {p.images?.[0] ? (
                  <img src={p.images[0]} alt="" className="size-10 rounded border object-cover" />
                ) : null}
                <div>
                  <p className="font-semibold text-secondary">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.categoryName} · {p.brandName} · SKU: {p.sku || p.offers[0]?.sku || "—"}
                  </p>
                </div>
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
          { header: "Status", cell: (p) => <StatusBadge status={p.status ?? p.approvalStatus} /> },
          {
            header: "Actions",
            cell: (p) => (
              <div className="flex gap-1.5">
                <Button asChild size="sm" variant="outline" title="Edit Product">
                  <Link href={`/admin/products/${p.id}/edit`}>
                    <Edit3 className="size-3.5" /> Edit
                  </Link>
                </Button>
                {p.approvalStatus !== "approved" ? (
                  <Button size="sm" onClick={() => void approve(p.id)}>
                    Approve
                  </Button>
                ) : null}
                {p.approvalStatus !== "rejected" ? (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      setRejectTarget(p);
                      setRejectReason("");
                    }}
                  >
                    Reject
                  </Button>
                ) : null}
              </div>
            ),
          },
        ]}
      />

      <Dialog open={Boolean(rejectTarget)} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Product</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">
            Provide a clear reason for rejecting <strong>{rejectTarget?.name}</strong>:
          </p>
          <Textarea
            rows={4}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g., Missing mandatory warranty details or blurry product images."
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => void confirmReject()}>
              Confirm Rejection
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Marketplace Tax & Commission Settings</DialogTitle>
          </DialogHeader>
          {settings ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Default Commission (%)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={settings.defaultCommissionPercent}
                    onChange={(e) =>
                      setSettings({ ...settings, defaultCommissionPercent: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Tax Mode</Label>
                  <Select
                    value={settings.taxMode}
                    onValueChange={(v) =>
                      setSettings({ ...settings, taxMode: v as "inclusive" | "exclusive" })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="inclusive">GST Inclusive</SelectItem>
                      <SelectItem value="exclusive">GST Exclusive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>TCS (%)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={settings.tcsPercent}
                    onChange={(e) =>
                      setSettings({ ...settings, tcsPercent: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>TDS (%)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={settings.tdsPercent}
                    onChange={(e) =>
                      setSettings({ ...settings, tdsPercent: Number(e.target.value) })
                    }
                  />
                </div>
              </div>
              <label className="flex items-center justify-between rounded-lg border p-3 text-sm">
                <span>Auto-Approve Vendor Products</span>
                <Switch
                  checked={settings.autoApproveProducts}
                  onCheckedChange={(c) => setSettings({ ...settings, autoApproveProducts: c })}
                />
              </label>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setSettingsOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={() => void saveSettings()}>Save Settings</Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
