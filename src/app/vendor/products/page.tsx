"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit3, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import type { UploadedImage } from "@/lib/cloudinary";
import { categoryService } from "@/services/category.service";
import { productService } from "@/services/product.service";
import { vendorService } from "@/services/vendor.service";
import { vendorProductSchema } from "@/validations/schemas";
import type { Brand, Category, MasterProduct, Vendor } from "@/types";
import { errMsg, inr, rupeesToPaise } from "@/utils/format";
import { CloudinaryUploader } from "@/components/common/CloudinaryUploader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type ProductFormValues = z.infer<typeof vendorProductSchema>;

export default function VendorProductsPage() {
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [products, setProducts] = useState<MasterProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MasterProduct | null>(null);
  const [images, setImages] = useState<UploadedImage[]>([]);

  const {
    register,
    setValue,
    watch,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(vendorProductSchema),
    defaultValues: {
      name: "",
      categoryId: "cat-electronics",
      brandId: "brand-soundcore",
      sku: "",
      priceRupees: 999,
      discountPercent: 0,
      stock: 10,
      deliveryChargeRupees: 0,
      estimatedDeliveryDays: "2–4 days",
      description: "",
    },
  });

  const load = async () => {
    setLoading(true);
    const [v, prods, cats, brs] = await Promise.all([
      vendorService.getMyVendorProfile(),
      productService.list({ limit: 100 }),
      categoryService.listCategories(),
      categoryService.listBrands(),
    ]);
    setVendor(v);
    setCategories(cats);
    setBrands(brs);
    if (v) {
      setProducts(prods.items.filter((p) => p.offers.some((o) => o.vendorId === v.id)));
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const openNew = () => {
    setEditing(null);
    setImages([]);
    reset({
      name: "",
      categoryId: categories[0]?.id ?? "cat-electronics",
      brandId: brands[0]?.id ?? "brand-soundcore",
      sku: "",
      priceRupees: 999,
      discountPercent: 0,
      stock: 10,
      deliveryChargeRupees: 0,
      estimatedDeliveryDays: "2–4 days",
      description: "",
    });
    setDialogOpen(true);
  };

  const openEdit = (p: MasterProduct) => {
    const offer = p.offers.find((o) => o.vendorId === vendor?.id) ?? p.offers[0];
    setEditing(p);
    setImages(p.images.map((url, idx) => ({ url, publicId: `existing-${idx}` })));
    reset({
      name: p.name,
      categoryId: p.categoryId,
      brandId: p.brandId,
      sku: offer?.sku ?? p.variants[0]?.sku ?? "",
      priceRupees: offer ? offer.pricePaise / 100 : 999,
      discountPercent: offer?.discountPercent ?? 0,
      stock: offer?.stock ?? 0,
      deliveryChargeRupees: offer ? offer.deliveryChargePaise / 100 : 0,
      estimatedDeliveryDays: offer?.estimatedDeliveryDays ?? "2–4 days",
      description: p.description,
    });
    setDialogOpen(true);
  };

  const onSubmit = async (values: ProductFormValues) => {
    if (!vendor) return;
    try {
      await productService.upsertVendorProduct({
        ...(editing ? { id: editing.id } : {}),
        name: values.name,
        description: values.description,
        categoryId: values.categoryId,
        brandId: values.brandId,
        sku: values.sku,
        pricePaise: rupeesToPaise(values.priceRupees),
        discountPercent: values.discountPercent,
        stock: values.stock,
        deliveryChargePaise: rupeesToPaise(values.deliveryChargeRupees),
        estimatedDeliveryDays: values.estimatedDeliveryDays,
        images: images.map((i) => i.url),
        vendorId: vendor.id,
        vendorName: vendor.storeName,
      });
      toast.success(editing ? "Product & offer updated" : "Product submitted for Admin approval");
      setDialogOpen(false);
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const handleDelete = async (id: string) => {
    await productService.remove(id);
    toast.success("Product deleted");
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products, SKUs & Inventory"
        description="Create listings, upload multi-angle Cloudinary photos, and manage pricing & stock"
        actions={
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openNew}>
                <Plus className="size-4" /> Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editing ? "Edit Product & Offer" : "Add New Product & Offer"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <Label>Product Name</Label>
                  <Input {...register("name")} />
                  {errors.name ? <p className="text-xs text-destructive">{errors.name.message}</p> : null}
                </div>
                <div className="space-y-1">
                  <Label>Category</Label>
                  <Select value={watch("categoryId")} onValueChange={(v) => setValue("categoryId", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Brand</Label>
                  <Select value={watch("brandId")} onValueChange={(v) => setValue("brandId", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {brands.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>SKU Code</Label>
                  <Input {...register("sku")} placeholder="SP-ANC-01" />
                  {errors.sku ? <p className="text-xs text-destructive">{errors.sku.message}</p> : null}
                </div>
                <div className="space-y-1">
                  <Label>Price (₹)</Label>
                  <Input type="number" step="0.01" {...register("priceRupees")} />
                  {errors.priceRupees ? <p className="text-xs text-destructive">{errors.priceRupees.message}</p> : null}
                </div>
                <div className="space-y-1">
                  <Label>Offer Discount (%)</Label>
                  <Input type="number" min="0" max="90" {...register("discountPercent")} />
                </div>
                <div className="space-y-1">
                  <Label>Inventory Stock</Label>
                  <Input type="number" min="0" {...register("stock")} />
                </div>
                <div className="space-y-1">
                  <Label>Delivery Charge (₹)</Label>
                  <Input type="number" min="0" {...register("deliveryChargeRupees")} />
                </div>
                <div className="space-y-1">
                  <Label>Estimated Delivery ETA</Label>
                  <Input {...register("estimatedDeliveryDays")} placeholder="2–4 days" />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label>Description</Label>
                  <Textarea rows={3} {...register("description")} />
                  {errors.description ? <p className="text-xs text-destructive">{errors.description.message}</p> : null}
                </div>
                <div className="sm:col-span-2">
                  <Label className="mb-2 block">Product Images (Cloudinary Multi-Upload)</Label>
                  <CloudinaryUploader
                    folder={`vendors/${vendor?.id ?? "store"}/products`}
                    multiple
                    maxImages={5}
                    value={images}
                    onChange={setImages}
                    label="Upload Product Photos"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : editing ? "Save Changes" : "Publish Offer"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <DataTable<MasterProduct>
        rows={products}
        rowKey={(p) => p.id}
        loading={loading}
        emptyTitle="No vendor listings yet"
        emptyDescription="Add your first product or attach an offer to an existing master product."
        columns={[
          {
            header: "Product",
            cell: (p) => (
              <div className="flex items-center gap-3">
                <div className="size-11 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {p.images[0] ? <img src={p.images[0]} alt="" className="size-full object-cover" /> : null}
                </div>
                <div>
                  <p className="font-semibold text-secondary">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.categoryName} · {p.brandName}</p>
                </div>
              </div>
            ),
          },
          {
            header: "SKU",
            cell: (p) => (
              <span className="font-mono text-xs">
                {p.offers.find((o) => o.vendorId === vendor?.id)?.sku ?? "—"}
              </span>
            ),
          },
          {
            header: "Price",
            cell: (p) => {
              const offer = p.offers.find((o) => o.vendorId === vendor?.id);
              return offer ? `${inr(offer.pricePaise)} (${offer.discountPercent}% off)` : "—";
            },
          },
          {
            header: "Stock",
            cell: (p) => p.offers.find((o) => o.vendorId === vendor?.id)?.stock ?? 0,
          },
          { header: "Status", cell: (p) => <StatusBadge status={p.approvalStatus} /> },
          {
            header: "Actions",
            cell: (p) => (
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                  <Edit3 className="size-3.5" /> Edit
                </Button>
                <ConfirmDialog title="Delete product?" description="This removes your listing from the marketplace." onConfirm={() => void handleDelete(p.id)}>
                  <Button size="sm" variant="ghost" className="text-destructive">
                    <Trash2 className="size-3.5" />
                  </Button>
                </ConfirmDialog>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
