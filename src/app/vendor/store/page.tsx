"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { UploadedImage } from "@/lib/cloudinary";
import { vendorService } from "@/services/vendor.service";
import type { Vendor } from "@/types";
import { errMsg } from "@/utils/format";
import { CloudinaryUploader } from "@/components/common/CloudinaryUploader";
import { LoadingSkeleton, PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function VendorStorePage() {
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(true);
  const [storeName, setStoreName] = useState("");
  const [storeDescription, setStoreDescription] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [logo, setLogo] = useState<UploadedImage[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void vendorService.getMyVendorProfile().then((v) => {
      setVendor(v);
      if (v) {
        setStoreName(v.storeName);
        setStoreDescription(v.storeDescription);
        setAddress(v.address);
        setCity(v.city);
        if (v.logoUrl) setLogo([{ url: v.logoUrl, publicId: "logo" }]);
      }
      setLoading(false);
    });
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;
  if (!vendor) return null;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await vendorService.updateProfile(vendor.id, {
        storeName,
        storeDescription,
        address,
        city,
        logoUrl: logo[0]?.url ?? null,
      });
      setVendor(updated);
      toast.success("Storefront updated");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Store Management"
        description={`Store slug: /${vendor.storeSlug}`}
        actions={<StatusBadge status={vendor.approvalStatus} />}
      />

      <form onSubmit={(e) => void save(e)} className="grid gap-4 rounded-xl border bg-card p-6 shadow-card sm:grid-cols-2">
        <div className="space-y-1">
          <Label>Store Name</Label>
          <Input value={storeName} onChange={(e) => setStoreName(e.target.value)} required />
        </div>
        <div className="space-y-1">
          <Label>City</Label>
          <Input value={city} onChange={(e) => setCity(e.target.value)} required />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <Label>Business Address</Label>
          <Input value={address} onChange={(e) => setAddress(e.target.value)} required />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <Label>Store Description</Label>
          <Textarea value={storeDescription} onChange={(e) => setStoreDescription(e.target.value)} rows={3} />
        </div>
        <div className="sm:col-span-2">
          <Label className="mb-2 block">Store Logo (Cloudinary)</Label>
          <CloudinaryUploader folder={`vendors/${vendor.id}/logo`} value={logo} onChange={setLogo} label="Upload Store Logo" />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Storefront"}
          </Button>
        </div>
      </form>
    </div>
  );
}
