"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, RefreshCw, Save, Send } from "lucide-react";
import { toast } from "sonner";
import type { UploadedImage } from "@/lib/cloudinary";
import { calculateProductPricing, generateProductSlug } from "@/lib/product-pricing";
import { adminService } from "@/services/admin.service";
import { categoryService } from "@/services/category.service";
import { productService } from "@/services/product.service";
import { vendorService } from "@/services/vendor.service";
import type {
  AttributeSet,
  Brand,
  Category,
  CategoryAttribute,
  MasterProduct,
  ProductImageAsset,
  ProductSettings,
  ProductVideoAsset,
  Vendor,
} from "@/types";
import { errMsg } from "@/utils/format";
import { LoadingSkeleton } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { CategoryTreePicker } from "./CategoryTreePicker";
import { ProductMediaManager } from "./ProductMediaManager";
import { ProductMultiPicker } from "./ProductMultiPicker";
import { RichTextEditor } from "./RichTextEditor";
import { SettlementBreakdownCard } from "./SettlementBreakdownCard";
import { VariantBuilder, type VariantDraft } from "./VariantBuilder";

export function ProductForm({
  initialProduct,
  mode = "vendor",
}: {
  initialProduct?: MasterProduct | null;
  mode?: "vendor" | "admin";
}) {
  const router = useRouter();
  const isEditing = Boolean(initialProduct?.id);
  const isAdminMode = mode === "admin";
  const listHref = isAdminMode ? "/admin/products" : "/vendor/products";

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<"draft" | "submit" | null>(null);
  const [generatingSku, setGeneratingSku] = useState(false);

  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [adminVendors, setAdminVendors] = useState<Vendor[]>([]);
  const [selectedVendorId, setSelectedVendorId] = useState(
    initialProduct?.vendorId ?? initialProduct?.offers?.[0]?.vendorId ?? "",
  );
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [attributeSets, setAttributeSets] = useState<AttributeSet[]>([]);
  const [settings, setSettings] = useState<ProductSettings | null>(null);
  const [allProducts, setAllProducts] = useState<MasterProduct[]>([]);
  const [dynamicAttributes, setDynamicAttributes] = useState<CategoryAttribute[]>([]);

  // Section A: Basic Info
  const [isEnabled, setIsEnabled] = useState(initialProduct?.isEnabled !== false);
  const [attributeSetId, setAttributeSetId] = useState(initialProduct?.attributeSetId ?? "");
  const [categoryId, setCategoryId] = useState(initialProduct?.categoryId ?? "");
  const [subcategoryId, setSubcategoryId] = useState(initialProduct?.subcategoryId ?? "");
  const [name, setName] = useState(initialProduct?.name ?? "");
  const [sku, setSku] = useState(
    initialProduct?.sku ?? initialProduct?.offers?.[0]?.sku ?? "",
  );
  const [slug, setSlug] = useState(initialProduct?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialProduct?.slug));
  const [shortDescription, setShortDescription] = useState(
    initialProduct?.shortDescription ?? "",
  );
  const [fullDescription, setFullDescription] = useState(
    initialProduct?.fullDescription ?? initialProduct?.description ?? "",
  );

  // Section B: Dynamic Attributes
  const [attrValues, setAttrValues] = useState<Record<string, string | number | boolean | string[]>>(
    (initialProduct?.attributes ?? {}) as Record<string, string | number | boolean | string[]>,
  );

  // Section C: Pricing & Tax
  const [taxClass, setTaxClass] = useState(initialProduct?.tax?.taxClass ?? "GST_18");
  const [mrpRupees, setMrpRupees] = useState(
    initialProduct?.pricing?.mrpPaise
      ? initialProduct.pricing.mrpPaise / 100
      : initialProduct?.offers?.[0]?.pricePaise
        ? initialProduct.offers[0].pricePaise / 100
        : 0,
  );
  const [sellingPriceRupees, setSellingPriceRupees] = useState(
    initialProduct?.pricing?.sellingPricePaise
      ? initialProduct.pricing.sellingPricePaise / 100
      : initialProduct?.offers?.[0]?.pricePaise
        ? initialProduct.offers[0].pricePaise / 100
        : 0,
  );

  // Section D: Inventory
  const [quantity, setQuantity] = useState(
    initialProduct?.inventory?.quantity ?? initialProduct?.offers?.[0]?.stock ?? 10,
  );
  const [stockStatus, setStockStatus] = useState<"in_stock" | "out_of_stock" | "preorder">(
    initialProduct?.inventory?.stockStatus ?? "in_stock",
  );
  const [lowStockThreshold, setLowStockThreshold] = useState(
    initialProduct?.inventory?.lowStockThreshold ?? 5,
  );
  const [hsnCode, setHsnCode] = useState(initialProduct?.tax?.hsnCode ?? "");
  const [weightGrams, setWeightGrams] = useState(initialProduct?.inventory?.weightGrams ?? 250);
  const [purchaseLimit, setPurchaseLimit] = useState(
    initialProduct?.inventory?.purchaseLimitPerCustomer ?? 10,
  );
  const [warehouse, setWarehouse] = useState(
    initialProduct?.inventory?.warehouse ?? "Primary Warehouse",
  );
  const [deliveryChargeRupees, setDeliveryChargeRupees] = useState(
    initialProduct?.offers?.[0]?.deliveryChargePaise
      ? initialProduct.offers[0].deliveryChargePaise / 100
      : 0,
  );
  const [estimatedDeliveryDays, setEstimatedDeliveryDays] = useState(
    initialProduct?.offers?.[0]?.estimatedDeliveryDays ?? "2–4 days",
  );

  // Section E: Brand & Seller
  const [brandId, setBrandId] = useState(initialProduct?.brandId ?? "");
  const [visibility, setVisibility] = useState<"catalog" | "search" | "both" | "hidden">(
    initialProduct?.visibility ?? "both",
  );
  const [countryOfManufacture, setCountryOfManufacture] = useState(
    initialProduct?.countryOfManufacture ?? "India",
  );
  const [returnPolicyCode, setReturnPolicyCode] = useState(
    initialProduct?.returnPolicy?.code ?? "RETURN_7D",
  );
  const [refundEligible, setRefundEligible] = useState(
    initialProduct?.refundEligible !== false,
  );
  const [regardingPrizeMoney, setRegardingPrizeMoney] = useState(
    Boolean(initialProduct?.regardingPrizeMoney),
  );

  // Section F: Variants
  const [variants, setVariants] = useState<VariantDraft[]>(() =>
    (initialProduct?.variants ?? []).map((v) => ({
      id: v.id,
      sku: v.sku,
      label: v.label,
      color: v.attributes?.color ?? "",
      size: v.attributes?.size ?? "",
      mrpRupees: v.mrpPaise ? v.mrpPaise / 100 : v.pricePaise / 100,
      priceRupees: v.pricePaise / 100,
      stock: v.stock,
      ...(v.imageUrl ? { imageUrl: v.imageUrl } : {}),
    })),
  );

  // Section G: Media
  const [featuredImage, setFeaturedImage] = useState<UploadedImage | null>(() => {
    if (initialProduct?.featuredImage?.url) {
      return {
        url: initialProduct.featuredImage.url,
        publicId: initialProduct.featuredImage.publicId ?? "",
      };
    }
    if (initialProduct?.images?.[0]) {
      return { url: initialProduct.images[0], publicId: "" };
    }
    return null;
  });
  const [gallery, setGallery] = useState<ProductImageAsset[]>(
    initialProduct?.imageAssets ?? [],
  );
  const [video, setVideo] = useState<ProductVideoAsset | null>(initialProduct?.video ?? null);

  // Section H: Related & Upsell
  const [relatedProductIds, setRelatedProductIds] = useState<string[]>(
    initialProduct?.relatedProductIds ?? [],
  );
  const [upSellProductIds, setUpSellProductIds] = useState<string[]>(
    initialProduct?.upSellProductIds ?? [],
  );
  const [crossSellProductIds, setCrossSellProductIds] = useState<string[]>(
    initialProduct?.crossSellProductIds ?? [],
  );

  // Section I: SEO
  const [metaTitle, setMetaTitle] = useState(initialProduct?.seo?.metaTitle ?? "");
  const [metaKeywords, setMetaKeywords] = useState(initialProduct?.seo?.metaKeywords ?? "");
  const [metaDescription, setMetaDescription] = useState(
    initialProduct?.seo?.metaDescription ?? "",
  );
  const [canonicalUrl, setCanonicalUrl] = useState(initialProduct?.seo?.canonicalUrl ?? "");

  // Section J: Additional
  const [remarks, setRemarks] = useState(initialProduct?.remarks ?? "");
  const [tagsText, setTagsText] = useState((initialProduct?.tags ?? []).join(", "));

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [v, allV, cats, brs, sets, cfg, prods] = await Promise.all([
          isAdminMode ? Promise.resolve(null) : vendorService.getMyVendorProfile(),
          isAdminMode ? adminService.listVendors().catch(() => [] as Vendor[]) : Promise.resolve([] as Vendor[]),
          categoryService.listCategories({ includeInactive: false }),
          categoryService.listBrands(),
          productService.getAttributeSets(),
          productService.getSettings(),
          productService.list({ limit: 60 }),
        ]);
        if (!active) return;
        setVendor(v);
        setAdminVendors(allV);
        if (isAdminMode && !initialProduct && allV[0]) {
          const approved = allV.find((x) => x.approvalStatus === "approved") ?? allV[0];
          setSelectedVendorId(approved.id);
        }
        setCategories(cats);
        setBrands(brs);
        setAttributeSets(sets);
        setSettings(cfg);
        setAllProducts(prods.items);

        if (!initialProduct) {
          const firstRoot = cats.find((c) => !c.parentCategory && c.isActive !== false);
          if (firstRoot) setCategoryId(firstRoot.id);
          if (brs[0]) setBrandId(brs[0].id);
          if (sets[0]) setAttributeSetId(sets[0].id);
          if (cfg.taxClasses.some((t) => t.code === "GST_18")) {
            setTaxClass("GST_18");
          } else if (cfg.taxClasses[0]) {
            setTaxClass(cfg.taxClasses[0].code);
          }
          if (cfg.returnPolicies[1]) setReturnPolicyCode(cfg.returnPolicies[1].code);
        }
      } catch (error) {
        if (active) toast.error(errMsg(error));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [initialProduct]);

  useEffect(() => {
    const targetId = subcategoryId || categoryId;
    if (!targetId) {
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
  }, [categoryId, subcategoryId]);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) {
      setSlug(generateProductSlug(value));
    }
    if (!metaTitle) {
      setMetaTitle(value.slice(0, 60));
    }
  };

  const handleGenerateSku = async () => {
    setGeneratingSku(true);
    try {
      const res = await productService.generateSku(name || "Product", categoryId);
      setSku(res.sku);
      if (!slugTouched) setSlug(res.slug);
      toast.success("Unique SKU generated");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setGeneratingSku(false);
    }
  };

  const selectedTaxClass = useMemo(() => {
    return (
      settings?.taxClasses.find((t) => t.code === taxClass) ??
      settings?.taxClasses[0] ?? { code: "GST_18", label: "GST 18%", gstPercent: 18 }
    );
  }, [settings, taxClass]);

  const pricingCalc = useMemo(() => {
    return calculateProductPricing({
      mrpPaise: Math.round((mrpRupees || sellingPriceRupees || 0) * 100),
      sellingPricePaise: Math.round((sellingPriceRupees || 0) * 100),
      gstPercent: selectedTaxClass.gstPercent,
      taxMode: settings?.taxMode ?? "inclusive",
      commissionPercent: settings?.defaultCommissionPercent ?? 10,
      tcsPercent: settings?.tcsPercent ?? 1,
      tdsPercent: settings?.tdsPercent ?? 0.1,
    });
  }, [mrpRupees, sellingPriceRupees, selectedTaxClass, settings]);

  const handleSave = async (action: "draft" | "submit") => {
    if (!name.trim() || name.trim().length < 2) {
      toast.error("Please enter a valid Product Name.");
      return;
    }
    if (!categoryId) {
      toast.error("Please select a Category.");
      return;
    }
    if (!brandId) {
      toast.error("Please select a Brand.");
      return;
    }
    if (sellingPriceRupees <= 0) {
      toast.error("Selling Price must be greater than ₹0.");
      return;
    }
    if (mrpRupees > 0 && mrpRupees < sellingPriceRupees) {
      toast.error("MRP must be greater than or equal to Selling Price.");
      return;
    }
    if (action === "submit") {
      if (!featuredImage?.url && gallery.length === 0) {
        toast.error("Please upload a Featured Image before submitting for approval.");
        return;
      }
      for (const attr of dynamicAttributes) {
        const val = attrValues[attr.name];
        const empty =
          val === undefined ||
          val === null ||
          (typeof val === "string" && val.trim() === "") ||
          (Array.isArray(val) && val.length === 0);
        if (attr.required && empty) {
          toast.error(`${attr.label} is required for this category.`);
          return;
        }
      }
    }

    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 20);

    const payload = {
      submitAction: action,
      isEnabled,
      attributeSetId,
      name: name.trim(),
      slug: slug.trim() || generateProductSlug(name),
      sku: sku.trim().toUpperCase(),
      categoryId,
      subcategoryId,
      brandId,
      shortDescription,
      fullDescription,
      taxClass: selectedTaxClass.code,
      mrpRupees: mrpRupees || sellingPriceRupees,
      sellingPriceRupees,
      quantity,
      stockStatus,
      lowStockThreshold,
      hsnCode,
      weightGrams,
      purchaseLimitPerCustomer: purchaseLimit,
      warehouse,
      deliveryChargeRupees,
      estimatedDeliveryDays,
      visibility,
      countryOfManufacture,
      returnPolicyCode,
      refundEligible,
      regardingPrizeMoney,
      attributes: attrValues,
      variants: variants.map((v) => ({
        id: v.id,
        sku: v.sku.trim().toUpperCase(),
        label: v.label,
        attributes: {
          ...(v.color ? { color: v.color } : {}),
          ...(v.size ? { size: v.size } : {}),
        },
        mrpRupees: v.mrpRupees || mrpRupees || sellingPriceRupees,
        priceRupees: v.priceRupees,
        stock: v.stock,
        ...(v.imageUrl ? { imageUrl: v.imageUrl } : {}),
        isActive: true,
      })),
      featuredImage: featuredImage ? { url: featuredImage.url, publicId: featuredImage.publicId } : null,
      imageAssets: gallery,
      video: video?.url ? video : null,
      relatedProductIds,
      upSellProductIds,
      crossSellProductIds,
      seo: {
        metaTitle: metaTitle.slice(0, 60),
        metaKeywords: metaKeywords.slice(0, 250),
        metaDescription: metaDescription.slice(0, 150),
        canonicalUrl,
      },
      remarks,
      tags,
      ...(isAdminMode && selectedVendorId ? { vendorId: selectedVendorId } : {}),
    };

    setSubmitting(action);
    try {
      if (isEditing && initialProduct) {
        await productService.updateFullProduct(initialProduct.id, payload);
        toast.success(
          action === "draft" ? "Product draft updated." : "Product updated successfully.",
        );
      } else {
        await productService.createFullProduct(payload);
        toast.success(
          action === "draft"
            ? "Product saved as draft."
            : isAdminMode
              ? "Product published successfully!"
              : "Product submitted for Admin approval!",
        );
      }
      router.push(listHref);
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setSubmitting(null);
    }
  };

  if (loading) {
    return <LoadingSkeleton rows={6} />;
  }

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href={listHref}>
              <ArrowLeft className="size-4" /> Back
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-bold text-secondary sm:text-2xl">
              {isEditing ? "Edit Product" : "Add New Product"}
            </h1>
            <p className="text-xs text-muted-foreground">
              Fields marked with <span className="text-destructive">*</span> are required for approval.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={submitting !== null}
            onClick={() => void handleSave("draft")}
          >
            {submitting === "draft" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            Save as Draft
          </Button>
          <Button
            type="button"
            disabled={submitting !== null}
            onClick={() => void handleSave("submit")}
          >
            {submitting === "submit" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            {isEditing ? "Save & Update" : isAdminMode ? "Publish Product" : "Submit for Approval"}
          </Button>
        </div>
      </div>

      {initialProduct?.rejectionReason ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <strong>Rejected by Admin:</strong> {initialProduct.rejectionReason}
        </div>
      ) : null}

      {/* Section A: Basic Product Information */}
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
          <h2 className="text-base font-bold text-secondary">A. Basic Product Information</h2>
          <label className="flex items-center gap-2 text-sm font-medium text-secondary">
            <span>Enable Product</span>
            <Switch checked={isEnabled} onCheckedChange={setIsEnabled} />
          </label>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>
              Attribute Set <span className="text-destructive">*</span>
            </Label>
            <Select value={attributeSetId} onValueChange={setAttributeSetId}>
              <SelectTrigger>
                <SelectValue placeholder="Select attribute set" />
              </SelectTrigger>
              <SelectContent>
                {attributeSets.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>
              Product Name <span className="text-destructive">*</span>
            </Label>
            <Input
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g., Wireless Noise-Cancelling Headphones"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label>
              Category & Subcategory <span className="text-destructive">*</span>
            </Label>
            <CategoryTreePicker
              categories={categories}
              selectedCategoryId={categoryId}
              selectedSubcategoryId={subcategoryId}
              onSelect={(cid, sid) => {
                setCategoryId(cid);
                setSubcategoryId(sid);
                setAttrValues({});
              }}
            />
          </div>

          <div className="space-y-1.5">
            <Label>SKU (Auto-generated, unique)</Label>
            <div className="flex gap-2">
              <Input
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="Click generate or enter unique SKU"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                title="Generate unique SKU"
                disabled={generatingSku}
                onClick={() => void handleGenerateSku()}
              >
                <RefreshCw className={`size-4 ${generatingSku ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>URL Slug</Label>
            <Input
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(generateProductSlug(e.target.value));
              }}
              placeholder="auto-generated-from-product-name"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label>
              Product Short Details <span className="text-destructive">*</span>
            </Label>
            <RichTextEditor
              value={shortDescription}
              onChange={setShortDescription}
              placeholder="Key highlights shown near the price..."
              minHeightClass="min-h-[110px]"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label>
              Product Full Details <span className="text-destructive">*</span>
            </Label>
            <RichTextEditor
              value={fullDescription}
              onChange={setFullDescription}
              placeholder="Detailed description, specifications, box contents..."
              minHeightClass="min-h-[170px]"
            />
          </div>
        </div>
      </section>

      {/* Section B: Category-wise Dynamic Attributes */}
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-card">
        <div className="border-b pb-3">
          <h2 className="text-base font-bold text-secondary">B. Category-wise Dynamic Attributes</h2>
          <p className="text-xs text-muted-foreground">
            Loaded dynamically from Admin category configuration.
          </p>
        </div>

        {dynamicAttributes.length === 0 ? (
          <p className="rounded-lg border border-dashed bg-muted/20 p-4 text-xs text-muted-foreground">
            No custom attributes are configured for the selected category yet.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {dynamicAttributes.map((attr) => {
              const current = attrValues[attr.name];
              return (
                <div key={attr.name} className="space-y-1.5">
                  <Label>
                    {attr.label}
                    {attr.unit ? ` (${attr.unit})` : ""}
                    {attr.required ? <span className="text-destructive"> *</span> : null}
                  </Label>

                  {attr.type === "select" ? (
                    <Select
                      value={typeof current === "string" ? current : ""}
                      onValueChange={(v) => setAttrValues((prev) => ({ ...prev, [attr.name]: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={`Select ${attr.label}`} />
                      </SelectTrigger>
                      <SelectContent>
                        {(attr.options ?? []).map((opt) => (
                          <SelectItem key={opt} value={opt}>
                            {opt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : attr.type === "radio" ? (
                    <div className="flex flex-wrap gap-3 pt-1">
                      {(attr.options ?? []).map((opt) => (
                        <label key={opt} className="flex items-center gap-1.5 text-xs">
                          <input
                            type="radio"
                            name={`attr-${attr.name}`}
                            checked={current === opt}
                            onChange={() => setAttrValues((prev) => ({ ...prev, [attr.name]: opt }))}
                            className="accent-primary"
                          />
                          {opt}
                        </label>
                      ))}
                    </div>
                  ) : attr.type === "multiselect" ? (
                    <div className="flex flex-wrap gap-2 rounded-lg border p-2">
                      {(attr.options ?? []).map((opt) => {
                        const arr = Array.isArray(current) ? current : [];
                        const checked = arr.includes(opt);
                        return (
                          <label key={opt} className="flex items-center gap-1.5 text-xs">
                            <Checkbox
                              checked={checked}
                              onCheckedChange={(c) => {
                                const next = c
                                  ? [...arr, opt]
                                  : arr.filter((x) => x !== opt);
                                setAttrValues((prev) => ({ ...prev, [attr.name]: next }));
                              }}
                            />
                            {opt}
                          </label>
                        );
                      })}
                    </div>
                  ) : attr.type === "boolean" || attr.type === "checkbox" ? (
                    <label className="flex items-center gap-2 pt-1 text-xs">
                      <Checkbox
                        checked={current === true}
                        onCheckedChange={(c) =>
                          setAttrValues((prev) => ({ ...prev, [attr.name]: Boolean(c) }))
                        }
                      />
                      <span>Yes</span>
                    </label>
                  ) : attr.type === "date" ? (
                    <Input
                      type="date"
                      value={typeof current === "string" ? current : ""}
                      onChange={(e) =>
                        setAttrValues((prev) => ({ ...prev, [attr.name]: e.target.value }))
                      }
                    />
                  ) : attr.type === "number" ? (
                    <Input
                      type="number"
                      placeholder={attr.placeholder}
                      value={typeof current === "number" || typeof current === "string" ? current : ""}
                      onChange={(e) =>
                        setAttrValues((prev) => ({
                          ...prev,
                          [attr.name]: e.target.value === "" ? "" : Number(e.target.value),
                        }))
                      }
                    />
                  ) : (
                    <Input
                      placeholder={attr.placeholder}
                      value={typeof current === "string" ? current : ""}
                      onChange={(e) =>
                        setAttrValues((prev) => ({ ...prev, [attr.name]: e.target.value }))
                      }
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section C: Pricing, Tax & Settlement Breakdown */}
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-card">
        <h2 className="border-b pb-3 text-base font-bold text-secondary">
          C. Pricing, Tax & Settlement Breakdown
        </h2>
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>TAX Class</Label>
              <Select value={taxClass} onValueChange={setTaxClass}>
                <SelectTrigger>
                  <SelectValue placeholder="Select GST class" />
                </SelectTrigger>
                <SelectContent>
                  {(settings?.taxClasses ?? []).map((t) => (
                    <SelectItem key={t.code} value={t.code}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Discount % (Auto)</Label>
              <Input readOnly value={`${pricingCalc.discountPercent}%`} className="bg-muted/40" />
            </div>
            <div className="space-y-1.5">
              <Label>MRP (₹)</Label>
              <Input
                type="number"
                step="0.01"
                value={mrpRupees || ""}
                onChange={(e) => setMrpRupees(Number(e.target.value))}
                placeholder="e.g., 1499"
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                Sell Price (₹) <span className="text-destructive">*</span>
              </Label>
              <Input
                type="number"
                step="0.01"
                value={sellingPriceRupees || ""}
                onChange={(e) => setSellingPriceRupees(Number(e.target.value))}
                placeholder="e.g., 999"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Final Customer Price (Auto)</Label>
              <Input
                readOnly
                value={`₹${(pricingCalc.finalPricePaise / 100).toFixed(2)}`}
                className="bg-muted/40 font-semibold text-secondary"
              />
            </div>
          </div>

          <SettlementBreakdownCard calc={pricingCalc} />
        </div>
      </section>

      {/* Section D: Inventory & Stock Management */}
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-card">
        <h2 className="border-b pb-3 text-base font-bold text-secondary">
          D. Inventory & Stock Management
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label>Quantity</Label>
            <Input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Stock Status</Label>
            <Select
              value={stockStatus}
              onValueChange={(v) => setStockStatus(v as "in_stock" | "out_of_stock" | "preorder")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="in_stock">In Stock</SelectItem>
                <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                <SelectItem value="preorder">Pre-order</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Low Stock Alert Threshold</Label>
            <Input
              type="number"
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>HSN Code</Label>
            <Select value={hsnCode || "__none__"} onValueChange={(v) => setHsnCode(v === "__none__" ? "" : v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select HSN code" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">None</SelectItem>
                {(settings?.hsnCodes ?? []).map((h) => (
                  <SelectItem key={h.code} value={h.code}>
                    {h.code} — {h.description}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Product Weight (GM)</Label>
            <Input
              type="number"
              value={weightGrams}
              onChange={(e) => setWeightGrams(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Purchase Limit / Customer</Label>
            <Input
              type="number"
              value={purchaseLimit}
              onChange={(e) => setPurchaseLimit(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Delivery Charge (₹)</Label>
            <Input
              type="number"
              value={deliveryChargeRupees}
              onChange={(e) => setDeliveryChargeRupees(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Warehouse</Label>
            <Input
              value={warehouse}
              onChange={(e) => setWarehouse(e.target.value)}
              placeholder="Primary Warehouse"
            />
          </div>
        </div>
      </section>

      {/* Section E: Brand & Seller Information */}
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-card">
        <h2 className="border-b pb-3 text-base font-bold text-secondary">
          E. Brand, Seller & Policies
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label>
              Select Brand <span className="text-destructive">*</span>
            </Label>
            <Select value={brandId} onValueChange={setBrandId}>
              <SelectTrigger>
                <SelectValue placeholder="Select brand" />
              </SelectTrigger>
              <SelectContent>
                {brands.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{isAdminMode ? "Select Seller" : "Seller (Authenticated Vendor)"}</Label>
            {isAdminMode && adminVendors.length > 0 ? (
              <Select value={selectedVendorId} onValueChange={setSelectedVendorId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select seller" />
                </SelectTrigger>
                <SelectContent>
                  {adminVendors.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.storeName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                readOnly
                value={isAdminMode ? "Bzness Hub Official" : (vendor?.storeName ?? "Current Vendor")}
                className="bg-muted/40"
              />
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Visibility</Label>
            <Select
              value={visibility}
              onValueChange={(v) => setVisibility(v as "catalog" | "search" | "both" | "hidden")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="both">Catalog & Search (Both)</SelectItem>
                <SelectItem value="catalog">Catalog Only</SelectItem>
                <SelectItem value="search">Search Only</SelectItem>
                <SelectItem value="hidden">Hidden</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Country of Manufacture</Label>
            <Input
              value={countryOfManufacture}
              onChange={(e) => setCountryOfManufacture(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Return Policy</Label>
            <Select value={returnPolicyCode} onValueChange={setReturnPolicyCode}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(settings?.returnPolicies ?? []).map((p) => (
                  <SelectItem key={p.code} value={p.code}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Est. Delivery Window</Label>
            <Input
              value={estimatedDeliveryDays}
              onChange={(e) => setEstimatedDeliveryDays(e.target.value)}
              placeholder="2–4 days"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-secondary">
            <Checkbox
              checked={refundEligible}
              onCheckedChange={(c) => setRefundEligible(Boolean(c))}
            />
            Refund Eligible
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-secondary">
            <Checkbox
              checked={regardingPrizeMoney}
              onCheckedChange={(c) => setRegardingPrizeMoney(Boolean(c))}
            />
            Regarding Prize Money Contest
          </label>
        </div>
      </section>

      {/* Section F: Product Configurations / Variants */}
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-card">
        <h2 className="border-b pb-3 text-base font-bold text-secondary">
          F. Product Configurations / Variants
        </h2>
        <VariantBuilder
          baseSku={sku}
          defaultMrp={mrpRupees}
          defaultPrice={sellingPriceRupees}
          value={variants}
          onChange={setVariants}
        />
      </section>

      {/* Section G: Product Images & Video */}
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-card">
        <h2 className="border-b pb-3 text-base font-bold text-secondary">
          G. Product Images & Video (Cloudinary WebP)
        </h2>
        <ProductMediaManager
          featuredImage={featuredImage}
          onFeaturedChange={setFeaturedImage}
          gallery={gallery}
          onGalleryChange={setGallery}
          video={video}
          onVideoChange={setVideo}
        />
      </section>

      {/* Section H: Related & Up-Sell Products */}
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-card">
        <h2 className="border-b pb-3 text-base font-bold text-secondary">
          H. Related, Up-Sell & Cross-Sell Products
        </h2>
        <div className="grid gap-4 lg:grid-cols-3">
          <ProductMultiPicker
            label="Related Products (Max 10)"
            allProducts={allProducts}
            {...(initialProduct?.id ? { excludeId: initialProduct.id } : {})}
            value={relatedProductIds}
            onChange={setRelatedProductIds}
          />
          <ProductMultiPicker
            label="Up-Sell Products (Max 10)"
            allProducts={allProducts}
            {...(initialProduct?.id ? { excludeId: initialProduct.id } : {})}
            value={upSellProductIds}
            onChange={setUpSellProductIds}
          />
          <ProductMultiPicker
            label="Cross-Sell Products (Max 10)"
            allProducts={allProducts}
            {...(initialProduct?.id ? { excludeId: initialProduct.id } : {})}
            value={crossSellProductIds}
            onChange={setCrossSellProductIds}
          />
        </div>
      </section>

      {/* Section I: SEO Information */}
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-card">
        <h2 className="border-b pb-3 text-base font-bold text-secondary">I. SEO Information</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <Label>Meta Title</Label>
              <span className="text-[11px] text-muted-foreground">{metaTitle.length} / 60</span>
            </div>
            <Input
              maxLength={60}
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              placeholder="60 letters"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Canonical URL (optional)</Label>
            <Input
              value={canonicalUrl}
              onChange={(e) => setCanonicalUrl(e.target.value)}
              placeholder={`/product/${slug || "your-product"}`}
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <div className="flex justify-between">
              <Label>Meta Keywords</Label>
              <span className="text-[11px] text-muted-foreground">{metaKeywords.length} / 250</span>
            </div>
            <Input
              maxLength={250}
              value={metaKeywords}
              onChange={(e) => setMetaKeywords(e.target.value)}
              placeholder="comma, separated, keywords"
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <div className="flex justify-between">
              <Label>Meta Description</Label>
              <span className="text-[11px] text-muted-foreground">{metaDescription.length} / 150</span>
            </div>
            <Textarea
              rows={3}
              maxLength={150}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              placeholder="Short summary for search engines..."
            />
          </div>
        </div>
      </section>

      {/* Section J: Additional Information */}
      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-card">
        <h2 className="border-b pb-3 text-base font-bold text-secondary">
          J. Additional Information
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Product Remarks</Label>
            <Input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g., 200 sold in 3 hours"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Product Tags (comma-separated)</Label>
            <Input
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="new, bestseller, gift"
            />
          </div>
        </div>
      </section>

      {/* Sticky Bottom Actions */}
      <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-end gap-3 rounded-xl border bg-card/95 p-3 shadow-lg backdrop-blur">
        <Button asChild variant="ghost" size="sm">
          <Link href={listHref}>Cancel</Link>
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={submitting !== null}
          onClick={() => void handleSave("draft")}
        >
          {submitting === "draft" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Save as Draft
        </Button>
        <Button
          type="button"
          disabled={submitting !== null}
          onClick={() => void handleSave("submit")}
        >
          {submitting === "submit" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          {isEditing ? "Save & Update" : "Submit for Approval"}
        </Button>
      </div>
    </div>
  );
}
