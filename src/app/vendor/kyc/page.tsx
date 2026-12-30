"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FileCheck2 } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { useAppDispatch, useAuth } from "@/hooks";
import { vendorService } from "@/services/vendor.service";
import { hydrateSession } from "@/store/slices/authSlice";
import type { Vendor, VendorKycDocument } from "@/types";
import { VENDOR_BUSINESS_TYPES, vendorKycSchema } from "@/validations/schemas";
import { errMsg } from "@/utils/format";
import type { UploadedImage } from "@/lib/cloudinary";
import { CloudinaryUploader } from "@/components/common/CloudinaryUploader";
import { LoadingSkeleton, PageHeader } from "@/components/common/States";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type VendorKycValues = z.infer<typeof vendorKycSchema>;

export default function VendorKycPage() {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploads, setUploads] = useState<UploadedImage[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<VendorKycValues>({
    resolver: zodResolver(vendorKycSchema),
    defaultValues: {
      storeName: "",
      businessType: "Proprietorship",
      panNumber: "",
      gstNumber: "",
      address: "",
      city: "",
      storeDescription: "",
      accountHolderName: "",
      accountNumber: "",
      ifscCode: "",
      bankName: "",
      upiId: "",
    },
  });

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const v = await vendorService.getMyVendorProfile();
        if (!active) return;
        setVendor(v);
        if (v) {
          setValue("storeName", v.storeName ?? "");
          setValue("businessType", (v.businessType as VendorKycValues["businessType"]) ?? "Proprietorship");
          setValue("gstNumber", v.gstNumber ?? "");
          setValue("address", v.address ?? "");
          setValue("city", v.city ?? "");
          setValue("storeDescription", v.storeDescription ?? "");
          setValue("accountHolderName", v.bankDetails?.accountHolderName ?? "");
          setValue("ifscCode", v.bankDetails?.ifscCode ?? "");
          setValue("bankName", v.bankDetails?.bankName ?? "");
          setValue("upiId", v.bankDetails?.upiId ?? "");
          if (v.kycDocuments?.length) {
            setUploads(
              v.kycDocuments.map((d) => ({
                url: d.url,
                publicId: d.publicId || d.id,
                fileName: d.name,
                ...(d.mimeType !== undefined ? { mimeType: d.mimeType } : {}),
                ...(d.sizeBytes !== undefined ? { sizeBytes: d.sizeBytes } : {}),
              })),
            );
          }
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
  }, [setValue]);

  const onSubmit = async (values: VendorKycValues) => {
    setSubmitting(true);
    try {
      const kycDocuments: VendorKycDocument[] = uploads.map((u, idx) => ({
        id: `kyc-${Date.now()}-${idx}`,
        name: u.fileName || `KYC Document ${idx + 1}`,
        docType: "supporting",
        url: u.url,
        publicId: u.publicId,
        ...(u.mimeType !== undefined ? { mimeType: u.mimeType } : {}),
        ...(u.sizeBytes !== undefined ? { sizeBytes: u.sizeBytes } : {}),
        verified: false,
        uploadedAt: new Date().toISOString(),
      }));

      const payload = { ...values, kycDocuments };
      const currentVendor = await vendorService.applyAsVendor({
        storeName: values.storeName,
        businessType: values.businessType,
        storeDescription: values.storeDescription,
        contactEmail: vendor?.contactEmail ?? user?.email ?? "",
        contactPhone: vendor?.contactPhone ?? user?.phone ?? "",
        address: values.address,
        city: values.city,
      });
      setVendor(currentVendor);
      await dispatch(hydrateSession());

      const updated =
        currentVendor.kycStatus === "rejected"
          ? await vendorService.resubmitKyc(payload)
          : await vendorService.submitKyc(payload);

      setVendor(updated);
      toast.success(
        currentVendor.kycStatus === "rejected"
          ? "KYC resubmitted for Admin review"
          : "KYC submitted for Admin review",
      );
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  const kycStatus = vendor?.kycStatus ?? "pending_kyc";
  const isLocked = kycStatus === "under_review" || kycStatus === "approved";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor KYC Submission"
        description="Submit business identity, bank details, and supporting documents for Admin approval"
        actions={<StatusBadge status={kycStatus} />}
      />

      {vendor?.rejectionReason && kycStatus === "rejected" ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <p className="font-semibold">Previous submission rejected</p>
          <p className="mt-1">{vendor.rejectionReason}</p>
        </div>
      ) : null}

      {isLocked && vendor ? (
        <div className="space-y-4 rounded-xl border bg-card p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
            <div>
              <p className="text-xs text-muted-foreground">Store Name</p>
              <h2 className="text-lg font-bold text-secondary">{vendor.storeName}</h2>
              <p className="text-xs text-muted-foreground">
                {vendor.businessType ?? "Business"} · {vendor.city}
              </p>
            </div>
            <StatusBadge status={vendor.accountStatus} />
          </div>
          <p className="text-sm text-muted-foreground">
            {kycStatus === "approved"
              ? "Your KYC is verified and approved. Editing is locked to protect your verified status."
              : "Your KYC submission is currently under Admin review. Editing is locked until review completes."}
          </p>
          {vendor.kycDocuments.length > 0 ? (
            <ul className="space-y-2">
              {vendor.kycDocuments.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                  <span className="inline-flex items-center gap-2 font-medium">
                    <FileCheck2 className="size-4 text-primary" /> {doc.name}
                  </span>
                  <StatusBadge
                    status={doc.verified ? "approved" : "under_review"}
                    text={doc.verified ? "Verified" : "Under Review"}
                  />
                </li>
              ))}
            </ul>
          ) : null}
          <Button asChild variant="outline">
            <Link href="/vendor/kyc-status">View Status Details</Link>
          </Button>
        </div>
      ) : (
        <form
          onSubmit={(e) => void handleSubmit(onSubmit)(e)}
          className="grid gap-4 rounded-xl border bg-card p-6 shadow-card sm:grid-cols-2"
        >
          <div className="space-y-1">
            <Label htmlFor="storeName">Business / Store Name</Label>
            <Input id="storeName" {...register("storeName")} />
            {errors.storeName ? <p className="text-xs text-destructive">{errors.storeName.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="businessType">Business Type</Label>
            <Select
              value={watch("businessType")}
              onValueChange={(v) => setValue("businessType", v as VendorKycValues["businessType"])}
            >
              <SelectTrigger id="businessType"><SelectValue /></SelectTrigger>
              <SelectContent>
                {VENDOR_BUSINESS_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="panNumber">PAN Number</Label>
            <Input id="panNumber" placeholder="ABCDE1234F" className="uppercase" {...register("panNumber")} />
            {errors.panNumber ? <p className="text-xs text-destructive">{errors.panNumber.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="gstNumber">GST Number (Optional)</Label>
            <Input id="gstNumber" placeholder="22ABCDE1234F1Z5" className="uppercase" {...register("gstNumber")} />
            {errors.gstNumber ? <p className="text-xs text-destructive">{errors.gstNumber.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="city">City</Label>
            <Input id="city" {...register("city")} />
            {errors.city ? <p className="text-xs text-destructive">{errors.city.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="address">Business Address</Label>
            <Input id="address" {...register("address")} />
            {errors.address ? <p className="text-xs text-destructive">{errors.address.message}</p> : null}
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="storeDescription">Store Description & Product Categories</Label>
            <Textarea id="storeDescription" {...register("storeDescription")} />
            {errors.storeDescription ? (
              <p className="text-xs text-destructive">{errors.storeDescription.message}</p>
            ) : null}
          </div>

          <div className="border-t pt-4 sm:col-span-2">
            <h3 className="text-sm font-bold text-secondary">Settlement Bank Details</h3>
          </div>
          <div className="space-y-1">
            <Label htmlFor="accountHolderName">Account Holder Name</Label>
            <Input id="accountHolderName" {...register("accountHolderName")} />
            {errors.accountHolderName ? (
              <p className="text-xs text-destructive">{errors.accountHolderName.message}</p>
            ) : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="accountNumber">Bank Account Number</Label>
            <Input id="accountNumber" inputMode="numeric" {...register("accountNumber")} />
            {errors.accountNumber ? (
              <p className="text-xs text-destructive">{errors.accountNumber.message}</p>
            ) : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="ifscCode">IFSC Code</Label>
            <Input id="ifscCode" placeholder="HDFC0001234" className="uppercase" {...register("ifscCode")} />
            {errors.ifscCode ? <p className="text-xs text-destructive">{errors.ifscCode.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="bankName">Bank Name</Label>
            <Input id="bankName" {...register("bankName")} />
            {errors.bankName ? <p className="text-xs text-destructive">{errors.bankName.message}</p> : null}
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="upiId">UPI ID (Optional)</Label>
            <Input id="upiId" placeholder="store@upi" {...register("upiId")} />
          </div>

          <div className="border-t pt-4 sm:col-span-2">
            <Label className="mb-2 block">Supporting KYC Documents (Any file type, max 5 MB each)</Label>
            <CloudinaryUploader
              folder="vendor-kyc"
              multiple
              maxImages={5}
              allowAnyFile
              value={uploads}
              onChange={setUploads}
              label="Upload KYC documents"
            />
          </div>

          <div className="pt-2 sm:col-span-2">
            <Button type="submit" disabled={submitting}>
              {submitting
                ? "Submitting..."
                : kycStatus === "rejected"
                  ? "Resubmit KYC for Admin Review"
                  : "Submit KYC for Admin Review"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
