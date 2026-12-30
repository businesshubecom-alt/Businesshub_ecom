"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit3, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { useDebounce } from "@/hooks";
import type { UploadedImage } from "@/lib/cloudinary";
import { categoryService } from "@/services/category.service";
import { productService } from "@/services/product.service";
import { vendorService } from "@/services/vendor.service";
import { vendorProductSchema } from "@/validations/schemas";
import type { Brand, Category, CategoryAttribute, MasterProduct, Vendor } from "@/types";
import { errMsg, inr, rupeesToPaise } from "@/utils/format";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DataTable } from "@/components/common/DataTable";
import { PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const CloudinaryUploader = dynamic(
  () => import("@/components/common/CloudinaryUploader").then((m) => m.CloudinaryUploader),
  { ssr: false },
);

type ProductFormValues = z.infer<typeof vendorProductSchema>;

export default function VendorProductsPage() {
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [products, setProducts] = useState<MasterProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MasterProduct | null>(null);
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [dynamicAttributes, setDynamicAttributes] = useState<CategoryAttribute[]>([]);
  const [attrValues, setAttrValues] = useState<Record<string, string | number | boolean>>({});

  const debouncedSearch = useDebounce(search, 250);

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
      categoryId: "",
      subcategoryId: "",
      brandId: "",
      sku: "",
      priceRupees: 999,
      discountPercent: 0,
      stock: 10,
      deliveryChargeRupees: 0,
      estimatedDeliveryDays: "2–4 days",
      description: "",
    },
  });

  const selectedCategoryId = watch("categoryId");
  const selectedSubcategoryId = watch("subcategoryId");

  const rootCategories = useMemo(
    () => categories.filter((c) => !c.parentCategory && c.isActive !== false),
    [categories],
  );
  const selectedCategoryObj = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId),
    [categories, selectedCategoryId],
  );
  const activeSubcategories = useMemo(
    () => (selectedCategoryObj?.subcategories ?? []).filter((s) => s.isActive !== false),
    [selectedCategoryObj],
  );

  const load = async () => {
    setLoading(true);
    try {
      const [v, prods, cats, brs] = await Promise.all([
        vendorService.getMyVendorProfile(),
        productService.list({ limit: 100 }),
        categoryService.listCategories({ includeInactive: false }),
        categoryService.listBrands(),
      ]);
      setVendor(v);
      setCategories(cats);
      setBrands(brs);
      if (v) {
        setProducts(prods.items.filter((p) => p.offers.some((o) => o.vendorId === v.id)));
      }
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    const targetId = selectedSubcategoryId || selectedCategoryId;
    if (!dialogOpen || !targetId) {
      setDynamicAttributes([]);
      return;
    }
    let active = true;
    void categoryService
      .getAttributes(targetId)
      .then((attrs) => {
        if (active) setDynamicAttributes(attrs);
      })
      .catch(() => {
        if (active) setDynamicAttributes([]);
      });
    return () => {
      active = false;
    };
  }, [dialogOpen, selectedCategoryId, selectedSubcategoryId]);

  const openNew = () => {
    setEditing(null);
    setImages([]);
    setAttrValues({});
    reset({
      name: "",
      categoryId: rootCategories[0]?.id ?? categories[0]?.id ?? "",
      subcategoryId: "",
      brandId: brands[0]?.id ?? "",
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
    setAttrValues(p.attributes ?? {});
    reset({
      name: p.name,
      categoryId: p.categoryId,
      subcategoryId: p.subcategoryId ?? "",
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

    for (const attr of dynamicAttributes) {
      const val = attrValues[attr.name];
      const empty = val === undefined || val === null || (typeof val === "string" && val.trim() === "");
      if (attr.required && empty) {
        toast.error(`${attr.label} is required for this category.`);
        return;
      }
    }

    try {
      await productService.upsertVendorProduct({
        ...(editing ? { id: editing.id } : {}),
        name: values.name,
        description: values.description,
        categoryId: values.categoryId,
        ...(values.subcategoryId ? { subcategoryId: values.subcategoryId } : {}),
        brandId: values.brandId,
        sku: values.sku,
        pricePaise: rupeesToPaise(values.priceRupees),
        discountPercent: values.discountPercent,
        stock: values.stock,
        deliveryChargePaise: rupeesToPaise(values.deliveryChargeRupees),
        estimatedDeliveryDays: values.estimatedDeliveryDays,
        images: images.map((i) => i.url),
        attributes: attrValues,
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
    try {
      await productService.remove(id);
      toast.success("Product deleted");
      await load();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const filteredProducts = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        (p.subcategoryName?.toLowerCase().includes(q) ?? false) ||
        p.offers.some((o) => o.sku.toLowerCase().includes(q)),
    );
  }, [products, debouncedSearch]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products, SKUs & Inventory"
        description="Select active categories, fill dynamic category attributes, and upload WebP product images"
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
                  <Select
                    value={selectedCategoryId}
                    onValueChange={(v) => {
                      setValue("categoryId", v);
                      setValue("subcategoryId", "");
                      setAttrValues({});
                    }}
                  >
                    <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                    <SelectContent>
                      {rootCategories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.categoryId ? <p className="text-xs text-destructive">{errors.categoryId.message}</p> : null}
                </div>
                <div className="space-y-1">
                  <Label>Subcategory</Label>
                  <Select
                    value={selectedSubcategoryId || "__none__"}
                    onValueChange={(v) => setValue("subcategoryId", v === "__none__" ? "" : v)}
                    disabled={activeSubcategories.length === 0}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={activeSubcategories.length ? "Select subcategory" : "No subcategories"} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">None</SelectItem>
                      {activeSubcategories.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Brand</Label>
                  <Select value={watch("brandId")} onValueChange={(v) => setValue("brandId", v)}>
                    <SelectTrigger><SelectValue placeholder="Select brand" /></SelectTrigger>
                    <SelectContent>
                      {brands.map((b) => (
                        <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>SKU</Label>
                  <Input {...register("sku")} />
                  {errors.sku ? <p className="text-xs text-destructive">{errors.sku.message}</p> : null}
                </div>
                <div className="space-y-1">
                  <Label>Price (₹)</Label>
                  <Input type="number" step="0.01" {...register("priceRupees")} />
                </div>
                <div className="space-y-1">
                  <Label>Discount (%)</Label>
                  <Input type="number" {...register("discountPercent")} />
                </div>
                <div className="space-y-1">
                  <Label>Stock Quantity</Label>
                  <Input type="number" {...register("stock")} />
                </div>
                <div className="space-y-1">
                  <Label>Delivery Charge (₹)</Label>
                  <Input type="number" step="0.01" {...register("deliveryChargeRupees")} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label>Estimated Delivery ETA</Label>
                  <Input {...register("estimatedDeliveryDays")} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label>Description</Label>
                  <Textarea {...register("description")} />
                  {errors.description ? <p className="text-xs text-destructive">{errors.description.message}</p> : null}
                </div>

                {dynamicAttributes.length > 0 ? (
                  <div className="space-y-3 rounded-xl border bg-muted/20 p-4 sm:col-span-2">
                    <p className="text-sm font-semibold text-secondary">Category-Specific Attributes</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {dynamicAttributes.map((attr) => (
                        <div key={attr.name} className="space-y-1">
                          <Label>
                            {attr.label} {attr.required ? <span className="text-destructive">*</span> : null}
                          </Label>
                          {attr.type === "select" ? (
                            <Select
                              value={String(attrValues[attr.name] ?? "")}
                              onValueChange={(v) => setAttrValues((prev) => ({ ...prev, [attr.name]: v }))}
                            >
                              <SelectTrigger><SelectValue placeholder={`Select ${attr.label}`} /></SelectTrigger>
                              <SelectContent>
                                {(attr.options ?? []).map((opt) => (
                                  <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : attr.type === "boolean" ? (
                            <div className="flex h-10 items-center gap-2">
                              <Checkbox
                                checked={Boolean(attrValues[attr.name])}
                                onCheckedChange={(checked) =>
                                  setAttrValues((prev) => ({ ...prev, [attr.name]: Boolean(checked) }))
                                }
                              />
                              <span className="text-xs text-muted-foreground">Yes</span>
                            </div>
                          ) : (
                            <Input
                              type={attr.type === "number" ? "number" : "text"}
                              value={String(attrValues[attr.name] ?? "")}
                              onChange={(e) =>
                                setAttrValues((prev) => ({
                                  ...prev,
                                  [attr.name]: attr.type === "number" ? e.target.value : e.target.value,
                                }))
                              }
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="space-y-1 sm:col-span-2">
                  <Label>Product Images (auto-converted to WebP)</Label>
                  <CloudinaryUploader
                    folder="vendor-products"
                    multiple
                    maxImages={5}
                    value={images}
                    onChange={setImages}
                    label="Upload product images"
                  />
                </div>

                <div className="pt-2 sm:col-span-2">
                  <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : editing ? "Update Product & Offer" : "Submit Product"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="relative max-w-sm">
        <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search your products, SKU, or category..."
          className="pl-8"
        />
      </div>

      <DataTable<MasterProduct>
        rows={filteredProducts}
        rowKey={(p) => p.id}
        loading={loading}
        columns={[
          {
            header: "Product",
            cell: (p) => (
              <div className="flex items-center gap-3">
                {p.images[0] ? (
                  <img
                    src={p.images[0]}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="size-10 rounded-lg border object-cover"
                  />
                ) : null}
                <div>
                  <p className="font-semibold text-secondary">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.categoryName}
                    {p.subcategoryName ? ` › ${p.subcategoryName}` : ""} · {p.brandName}
                  </p>
                </div>
              </div>
            ),
          },
          {
            header: "SKU / Price",
            cell: (p) => {
              const offer = p.offers.find((o) => o.vendorId === vendor?.id) ?? p.offers[0];
              return (
                <div className="text-xs">
                  <p className="font-semibold text-secondary">{offer ? inr(offer.pricePaise) : "—"}</p>
                  <p className="text-muted-foreground">{offer?.sku ?? "—"}</p>
                </div>
              );
            },
          },
          {
            header: "Stock",
            cell: (p) => {
              const offer = p.offers.find((o) => o.vendorId === vendor?.id) ?? p.offers[0];
              return <span className="font-semibold">{offer?.stock ?? 0}</span>;
            },
          },
          { header: "Status", cell: (p) => <StatusBadge status={p.approvalStatus} /> },
          {
            header: "Actions",
            cell: (p) => (
              <div className="flex items-center gap-1.5">
                <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                  <Edit3 className="size-3.5" /> Edit
                </Button>
                <ConfirmDialog
                  title="Delete product?"
                  description={`This will permanently remove "${p.name}".`}
                  confirmLabel="Delete"
                  onConfirm={() => void handleDelete(p.id)}
                >
                  <Button size="sm" variant="destructive">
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
