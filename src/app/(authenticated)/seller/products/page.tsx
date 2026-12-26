"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useMe } from "@/lib/auth";
import { errMsg, inr } from "@/lib/format";
import { useSellerProducts, type SellerDashboardProduct } from "@/lib/dashboard";
import { PageTitle, StatusBadge } from "@/components/site/bits";
import { Panel, SimpleTable } from "@/components/site/Dashboard";
import { Field } from "@/components/site/Field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { addDemoNotification } from "@/lib/demo-session";
import { demoProducts } from "@/lib/demo-data";
import { encodeDemoProductImage, getDemoProducts, saveDemoProduct } from "@/lib/demo-products";
import { LOCAL_CATEGORIES } from "@/lib/local-store";

export default function SellerProductsPage() {
  const { data: me } = useMe();
  const { data: products, refetch } = useSellerProducts();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<SellerDashboardProduct | null>(null);
  const [saving, setSaving] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const { data: categories } = useQuery<{ id: string; name: string; slug: string }[]>({
    queryKey: ["categories"],
    queryFn: async () => LOCAL_CATEGORIES,
  });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!me?.seller) return;
    const form = new FormData(event.currentTarget);
    setSaving(true);
    const values = {
      name: String(form.get("name")),
      description: String(form.get("description")),
      price_paise: Math.round(Number(form.get("price")) * 100),
      discount_percent: Number(form.get("discount") || 0),
      stock: Number(form.get("stock")),
      category_id: String(form.get("category")) || null,
      seller_id: me.seller.id,
    };
    const file = form.get("image");
    const productImage = file instanceof File && file.size ? file : null;
    const selectedCategory = categories?.find((category) => category.id === values.category_id);
    const category = selectedCategory
      ? { id: selectedCategory.id, name: selectedCategory.name, slug: selectedCategory.slug }
      : demoProducts[0]!.category;
    const existing = editing ? products?.find((product) => product.id === editing.id) : undefined;
    const existingDemoProduct = editing ? getDemoProducts().find((product) => product.id === editing.id) : undefined;
    const submittedAt = new Date().toISOString();
    let imageUrl: string | null = existingDemoProduct?.images[0]?.url ?? null;
    if (productImage) {
      try {
        imageUrl = await encodeDemoProductImage(productImage);
      } catch (error) {
        setSaving(false);
        toast.error(errMsg(error));
        return;
      }
    }
    if (existingDemoProduct?.status === "approved") {
      try {
        saveDemoProduct({
          ...existingDemoProduct,
          pending_changes: { ...values, ...(productImage ? { image_data_url: imageUrl } : {}) },
          updated_at: submittedAt,
        });
      } catch (error) {
        setSaving(false);
        toast.error(errMsg(error));
        return;
      }
      const notificationAt = new Date().toISOString();
      addDemoNotification({
        id: crypto.randomUUID(),
        user_id: me.id,
        type: "product_changes_submitted",
        title: "Product changes submitted",
        body: `${values.name} is awaiting Super Admin review. The live listing remains unchanged until approval.`,
        link: "/seller/products",
        is_read: false,
        created_at: notificationAt,
      });
      addDemoNotification({
        id: crypto.randomUUID(),
        user_id: "demo-admin",
        type: "product_changes_pending",
        title: "Product changes need review",
        body: `${values.name} has updated details awaiting approval.`,
        link: "/admin/products",
        is_read: false,
        created_at: notificationAt,
      });
      setSaving(false);
      toast.success("Changes submitted — awaiting Super Admin review");
      setEditing(null);
      setImageFile(null);
      setFormKey((key) => key + 1);
      await refetch();
      await qc.invalidateQueries();
      return;
    }
    try {
      saveDemoProduct({
        ...(existingDemoProduct ?? demoProducts[0]!),
        id: existing?.id ?? crypto.randomUUID(),
        ...values,
        seller_id: "demo-seller",
        seller_user_id: me.id,
        seller: { store_name: me.seller.store_name || "Bzness Hub Demo Store" },
        category_id: values.category_id ?? category.id,
        category,
        status: "pending",
        is_active: false,
        rejection_reason: null,
        pending_changes: null,
        created_at: existing?.created_at ?? submittedAt,
        updated_at: submittedAt,
        images: imageUrl ? [{ id: existingDemoProduct?.images[0]?.id ?? crypto.randomUUID(), url: imageUrl, sort_order: 0 }] : [],
      });
    } catch (error) {
      setSaving(false);
      toast.error(errMsg(error));
      return;
    }
    const notificationAt = new Date().toISOString();
    addDemoNotification({
      id: crypto.randomUUID(),
      user_id: me.id,
      type: "product_submitted",
      title: "Product submitted for review",
      body: `${values.name} is pending Super Admin approval and will not appear in the marketplace until approved.`,
      link: "/seller/products",
      is_read: false,
      created_at: notificationAt,
    });
    addDemoNotification({
      id: crypto.randomUUID(),
      user_id: "demo-admin",
      type: "product_pending",
      title: "Product needs review",
      body: `${values.name} was submitted by a seller and is awaiting approval.`,
      link: "/admin/products",
      is_read: false,
      created_at: notificationAt,
    });
    setSaving(false);
    toast.success("Product submitted — awaiting Super Admin review");
    setEditing(null);
    setImageFile(null);
    setFormKey((key) => key + 1);
    await refetch();
    await qc.invalidateQueries();
  };

  return (
    <>
      <PageTitle title="Products" text="Add listings and track approval status." />
      <Panel title={editing ? "Edit product" : "Add product"} className="border-primary/15 bg-gradient-to-br from-card to-primary/[0.03]">
        <form key={editing?.id ?? `new-${formKey}`} onSubmit={(event) => void submit(event)} className="grid gap-4 sm:grid-cols-2">
          <Field name="name" label="Product name" className="sm:col-span-2"><Input name="name" defaultValue={String(editing?.name ?? "")} required /></Field>
          <Field name="price" label="Price (₹)"><Input name="price" type="number" min="1" step="0.01" defaultValue={editing ? Number(editing.price_paise) / 100 : ""} required /></Field>
          <Field name="discount" label="Discount (%)"><Input name="discount" type="number" min="0" max="90" defaultValue={String(editing?.discount_percent ?? 0)} /></Field>
          <Field name="stock" label="Stock"><Input name="stock" type="number" min="0" defaultValue={String(editing?.stock ?? 0)} required /></Field>
          <Field name="category" label="Category">
            <Select name="category" defaultValue={String(editing?.category_id ?? "")}>
              <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent>{categories?.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field name="description" label="Description" className="sm:col-span-2"><Textarea name="description" defaultValue={String(editing?.description ?? "")} /></Field>
          <Field name="image" label="Product image" className="sm:col-span-2">
            <Input
              name="image"
              type="file"
              accept="image/*"
              onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
            />
            {imagePreview ? <img src={imagePreview} alt="Selected product preview" className="mt-3 size-28 rounded-lg border object-cover" /> : null}
          </Field>
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Submit changes" : "Submit product"}</Button>
            {editing ? <Button type="button" variant="outline" onClick={() => { setEditing(null); setImageFile(null); }}>Cancel</Button> : null}
          </div>
        </form>
      </Panel>
      <div className="mt-6">
        <SimpleTable
          rows={products}
          rowKey={(row) => row.id}
          empty={<p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No products yet.</p>}
          columns={[
            { head: "Image", cell: (row) => row.image_url ? <img src={row.image_url} alt="" className="size-12 rounded-lg object-cover" /> : <span className="flex size-12 items-center justify-center rounded-lg bg-muted text-xs text-muted-foreground">No image</span> },
            { head: "Product", cell: (row) => <div><p className="font-medium">{row.name}</p><p className="text-xs text-muted-foreground">{inr(row.price_paise)}</p></div> },
            { head: "Stock", cell: (row) => row.stock },
            { head: "Status", cell: (row) => row.pending_changes ? <StatusBadge status={row.status} text="Changes pending" /> : <StatusBadge status={row.status} /> },
            { head: "Admin reason", cell: (row) => row.rejection_reason ? <span className="block max-w-xs whitespace-normal text-xs text-muted-foreground">{row.rejection_reason}</span> : "—" },
            { head: "Action", cell: (row) => <Button size="sm" variant="outline" onClick={() => setEditing(row)}>Edit</Button> },
          ]}
        />
      </div>
    </>
  );
}
