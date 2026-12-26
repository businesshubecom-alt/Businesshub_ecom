"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useMe } from "@/lib/auth";
import { errMsg } from "@/lib/format";
import { uploadImage } from "@/lib/media";
import { updateLocalSeller } from "@/lib/local-store";
import { PageTitle, StatusBadge } from "@/components/site/bits";
import { Panel } from "@/components/site/Dashboard";
import { Field } from "@/components/site/Field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

export default function SellerStorePage() {
  const { data: me, refetch } = useMe();
  const seller = me?.seller;
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!seller) return;
    const form = new FormData(event.currentTarget);
    setSaving(true);
    updateLocalSeller(seller.id, {
      store_name: String(form.get("store_name")),
      store_description: String(form.get("store_description")),
      contact_email: String(form.get("contact_email")),
      contact_phone: String(form.get("contact_phone")),
      address: String(form.get("address")),
    });
    setSaving(false);
    toast.success("Store profile updated");
    await refetch();
  };

  const changeLogo = async (file: File | undefined) => {
    if (!file || !me?.seller) return;
    try {
      const url = await uploadImage(file, me.id, "seller-logo");
      updateLocalSeller(me.seller.id, { logo_url: url });
      toast.success("Store logo updated");
      await refetch();
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  if (!seller) return <PageTitle title="Store profile" text="A seller profile will appear after membership activation." />;
  return (
    <>
      <PageTitle title="Store profile" text={`Seller code: ${seller.seller_code}`}>
        <StatusBadge status={seller.status} />
      </PageTitle>
      <Panel title="Public store details">
        <form onSubmit={(event) => void submit(event)} className="grid gap-4 sm:grid-cols-2">
          <Field name="store_name" label="Store name"><Input name="store_name" defaultValue={seller.store_name} required /></Field>
          <Field name="contact_email" label="Contact email"><Input name="contact_email" type="email" defaultValue={seller.contact_email} required /></Field>
          <Field name="contact_phone" label="Contact phone"><Input name="contact_phone" defaultValue={seller.contact_phone} required /></Field>
          <Field name="address" label="Address"><Input name="address" defaultValue={seller.address} required /></Field>
          <Field name="store_description" label="Store description" className="sm:col-span-2"><Textarea name="store_description" defaultValue={seller.store_description} /></Field>
          <Field name="logo" label="Store logo" className="sm:col-span-2"><Input type="file" accept="image/*" onChange={(event) => void changeLogo(event.target.files?.[0])} /></Field>
          <div className="sm:col-span-2"><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save profile"}</Button></div>
        </form>
      </Panel>
    </>
  );
}
