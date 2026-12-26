"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { errMsg, inr } from "@/lib/format";
import { PageTitle, ReasonDialog, StatusBadge } from "@/components/site/bits";
import { Panel, SimpleTable } from "@/components/site/Dashboard";
import { Button } from "@/components/ui/button";
import { addDemoNotification, getDemoSellerApproved } from "@/lib/demo-session";
import { getDemoProducts, saveDemoProduct, updateDemoProduct, encodeDemoProductImage } from "@/lib/demo-products";
import { demoProducts } from "@/lib/demo-data";
import { LOCAL_CATEGORIES } from "@/lib/local-store";
import { Field } from "@/components/site/Field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type AdminProductRow = {
  id: string;
  name: string;
  price_paise: number;
  status: string;
  pending_changes: unknown;
  rejection_reason: string | null;
  seller_id: string;
  seller_user_id?: string;
  seller?: { store_name: string; seller_code?: string } | null;
  image_url: string | null;
  approvals: { id: string; action: string; reason: string | null; created_at: string }[];
};

export default function AdminProductsPage() {
  const qc = useQueryClient();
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

  const addProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const values = {
      name: String(form.get("name")),
      description: String(form.get("description")),
      price_paise: Math.round(Number(form.get("price")) * 100),
      discount_percent: Number(form.get("discount") || 0),
      stock: Number(form.get("stock")),
      category_id: String(form.get("category")) || null,
    };
    const file = form.get("image");
    const productImage = file instanceof File && file.size ? file : null;
    setSaving(true);
    const selectedCategory = categories?.find((category) => category.id === values.category_id);
    const category = selectedCategory ?? demoProducts[0]!.category;
    let imageUrl: string | null = null;
    if (productImage) {
      try {
        imageUrl = await encodeDemoProductImage(productImage);
      } catch (error) {
        setSaving(false);
        toast.error(errMsg(error));
        return;
      }
    }
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    try {
      saveDemoProduct({
        ...demoProducts[0]!,
        id,
        name: values.name,
        description: values.description,
        price_paise: values.price_paise,
        discount_percent: values.discount_percent,
        stock: values.stock,
        category_id: values.category_id ?? category.id,
        category,
        seller_id: "demo-admin",
        seller: { store_name: "Bzness Hub Admin Store", seller_code: "ADMIN-STORE" },
        status: "approved",
        is_active: true,
        rating_avg: 0,
        rating_count: 0,
        sold_count: 0,
        images: imageUrl ? [{ id: crypto.randomUUID(), url: imageUrl, sort_order: 0 }] : [],
        rejection_reason: null,
        pending_changes: null,
        approvals: [{ id: crypto.randomUUID(), action: "approved", reason: "Added by Super Admin", created_at: now }],
        created_at: now,
        updated_at: now,
      });
    } catch (error) {
      setSaving(false);
      toast.error(errMsg(error));
      return;
    }
    setSaving(false);
    setImageFile(null);
    setFormKey((key) => key + 1);
    formElement.reset();
    toast.success("Admin store product added to the marketplace");
    await qc.invalidateQueries();
  };

  const { data } = useQuery<AdminProductRow[]>({
    queryKey: ["admin-products"],
    queryFn: async () =>
      getDemoProducts().map((p, index) => ({
        ...p,
        seller: { store_name: p.seller.store_name, seller_code: `DEMO-${index + 1}` },
        seller_user_id: p.seller_user_id ?? (p.seller_id === "demo-seller" && getDemoSellerApproved() ? "demo-customer" : p.seller_id),
        image_url: p.images[0]?.url ?? null,
        approvals: p.approvals ?? [{ id: `approval-${index}`, action: p.status, reason: p.rejection_reason, created_at: p.created_at }],
      })),
  });

  const review = async (id: string, action: "approve" | "reject" | "deactivate" | "reactivate", reason?: string) => {
    const current = data?.find((product) => product.id === id);
    if (!current) return;
    const now = new Date().toISOString();
    const pendingChanges = typeof current.pending_changes === "object" && current.pending_changes !== null
      ? (current.pending_changes as Record<string, unknown>)
      : null;
    const reviewingEdit = current.status === "approved" && pendingChanges !== null;
    const rejectedEdit = action === "reject" && reviewingEdit;
    const { image_data_url: imageDataUrl, ...productChanges } = pendingChanges ?? {};
    const existingDemoProduct = getDemoProducts().find((product) => product.id === id);
    const updated = updateDemoProduct(id, {
      ...(action === "approve" ? productChanges : {}),
      status: rejectedEdit ? "approved" : action === "approve" ? "approved" : action === "reject" ? "rejected" : action === "deactivate" ? "inactive" : "approved",
      is_active: rejectedEdit ? true : action === "approve" || action === "reactivate",
      rejection_reason: action === "reject" || action === "deactivate" ? reason ?? null : null,
      pending_changes: null,
      images:
        action === "approve" && typeof imageDataUrl === "string"
          ? [{ id: crypto.randomUUID(), url: imageDataUrl, sort_order: 0 }]
          : existingDemoProduct?.images ?? [],
      approvals: [...(current.approvals ?? []), { id: crypto.randomUUID(), action, reason: reason ?? null, created_at: now }],
    });
    if (!updated) {
      toast.error("This product cannot be changed.");
      return;
    }
    const notificationTitle =
      action === "approve"
        ? reviewingEdit ? "Product changes approved" : "Product approved"
        : action === "reject"
          ? reviewingEdit ? "Product changes rejected" : "Product rejected"
          : action === "deactivate"
            ? "Product deactivated"
            : "Product reactivated";
    const notificationBody =
      action === "approve"
        ? reviewingEdit
          ? `${current.name} changes were approved and are now live.`
          : `${current.name} was approved and is now live.`
        : action === "reject"
          ? reviewingEdit
            ? `${current.name} changes were rejected; the current live listing is unchanged. Reason: ${reason ?? "No reason provided."}`
            : `${current.name} was rejected. Reason: ${reason ?? "No reason provided."}`
          : action === "deactivate"
            ? `${current.name} was removed from the marketplace.${reason ? ` Reason: ${reason}` : ""}`
            : `${current.name} was returned to the marketplace.`;
    addDemoNotification({
      id: crypto.randomUUID(),
      user_id: current.seller_user_id ?? current.seller_id,
      type: action === "approve" ? "product_approved" : action === "reject" ? "product_rejected" : "product_updated",
      title: notificationTitle,
      body: notificationBody,
      link: current.seller_id === "demo-admin" ? "/admin/products" : "/seller/products",
      is_read: false,
      created_at: now,
    });
    toast.success(`Product ${action}d`);
    await qc.invalidateQueries();
  };

  return (
    <>
      <PageTitle title="Products & inventory" text="Manage marketplace listings, publish Admin Store products, and review seller submissions." />
      <Panel title="Add to Bzness Hub Admin Store" className="mb-6 border-primary/15 bg-gradient-to-br from-card to-primary/[0.03]">
        <form key={formKey} onSubmit={(event) => void addProduct(event)} className="grid gap-4 sm:grid-cols-2">
          <Field name="name" label="Product name" className="sm:col-span-2"><Input name="name" required maxLength={140} /></Field>
          <Field name="price" label="Price (₹)"><Input name="price" type="number" min="1" step="0.01" required /></Field>
          <Field name="discount" label="Discount (%)"><Input name="discount" type="number" min="0" max="90" defaultValue="0" /></Field>
          <Field name="stock" label="Stock"><Input name="stock" type="number" min="0" defaultValue="0" required /></Field>
          <Field name="category" label="Category">
            <Select name="category" required>
              <SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger>
              <SelectContent>{categories?.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field name="description" label="Description" className="sm:col-span-2"><Textarea name="description" rows={3} /></Field>
          <Field name="image" label="Product image" className="sm:col-span-2">
            <Input name="image" type="file" accept="image/*" onChange={(event) => setImageFile(event.target.files?.[0] ?? null)} />
            {imagePreview ? <img src={imagePreview} alt="Selected product preview" className="mt-3 size-28 rounded-lg border object-cover" /> : null}
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={saving}>{saving ? "Saving product…" : "Add product"}</Button>
          </div>
        </form>
      </Panel>
      <PageTitle title="Seller submissions" text="Approve listings and review pending product changes before they go live." />
      <SimpleTable
        rows={data}
        rowKey={(row) => row.id}
        empty={<p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No products found.</p>}
        columns={[
          {
            head: "Product",
            cell: (row) => {
              const changes = typeof row.pending_changes === "object" && row.pending_changes !== null && !Array.isArray(row.pending_changes) ? (row.pending_changes as Record<string, unknown>) : null;
              const imageUrl = typeof changes?.["image_data_url"] === "string" ? changes["image_data_url"] : row.image_url;
              return (
                <div className="flex items-center gap-3">
                  {imageUrl ? <img src={imageUrl} alt="" className="size-12 shrink-0 rounded-lg object-cover" /> : <span className="size-12 shrink-0 rounded-lg bg-muted" />}
                  <div>
                    <p className="font-medium">{changes?.["name"] ? String(changes["name"]) : row.name}</p>
                    <p className="text-xs text-muted-foreground">{row.seller?.store_name ?? row.seller_id}</p>
                  </div>
                </div>
              );
            },
          },
          {
            head: "Price",
            cell: (row) => {
              const changes = typeof row.pending_changes === "object" && row.pending_changes !== null && !Array.isArray(row.pending_changes) ? (row.pending_changes as Record<string, unknown>) : null;
              return inr(Number(changes?.["price_paise"] ?? row.price_paise));
            },
          },
          { head: "Status", cell: (row) => (row.pending_changes ? <StatusBadge status={row.status} text="Changes pending" /> : <StatusBadge status={row.status} />) },
          { head: "History", cell: (row) => <span className="text-xs text-muted-foreground">{row.approvals.length} action(s)</span> },
          {
            head: "Actions",
            cell: (row) => (
              <div className="flex flex-wrap gap-1">
                {row.status === "pending" || row.pending_changes ? <Button size="sm" onClick={() => void review(row.id, "approve")}>Approve</Button> : null}
                {row.status === "pending" || row.pending_changes ? <ReasonDialog title="Reject product" onSubmit={(reason) => void review(row.id, "reject", reason)}><Button size="sm" variant="destructive">Reject</Button></ReasonDialog> : null}
                {row.status === "approved" ? <ReasonDialog title="Deactivate product" required={false} onSubmit={(reason) => void review(row.id, "deactivate", reason)}><Button size="sm" variant="outline">Deactivate</Button></ReasonDialog> : null}
                {row.status === "inactive" ? <Button size="sm" variant="outline" onClick={() => void review(row.id, "reactivate")}>Reactivate</Button> : null}
              </div>
            ),
          },
        ]}
      />
    </>
  );
}
