"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";
import { vendorService } from "@/services/vendor.service";
import { bankDetailsSchema } from "@/validations/schemas";
import type { Vendor } from "@/types";
import { errMsg } from "@/utils/format";
import { LoadingSkeleton, PageHeader } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type BankValues = z.infer<typeof bankDetailsSchema>;

export default function VendorProfilePage() {
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(true);
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<BankValues>({
    resolver: zodResolver(bankDetailsSchema),
  });

  useEffect(() => {
    void vendorService.getMyVendorProfile().then((v) => {
      setVendor(v);
      if (v) {
        setContactEmail(v.contactEmail);
        setContactPhone(v.contactPhone);
        if (v.bankDetails) {
          reset({
            accountHolderName: v.bankDetails.accountHolderName,
            accountNumber: "",
            ifscCode: v.bankDetails.ifscCode,
            bankName: v.bankDetails.bankName,
            upiId: v.bankDetails.upiId ?? "",
          });
        }
      }
      setLoading(false);
    });
  }, [reset]);

  if (loading) return <LoadingSkeleton rows={4} />;
  if (!vendor) return null;

  const saveBank = async (values: BankValues) => {
    try {
      const updated = await vendorService.updateBankDetails(vendor.id, {
        accountHolderName: values.accountHolderName,
        accountNumberMasked: `XXXX XXXX ${values.accountNumber.slice(-4)}`,
        ifscCode: values.ifscCode,
        bankName: values.bankName,
        ...(values.upiId ? { upiId: values.upiId } : {}),
      });
      setVendor(updated);
      toast.success("Bank settlement details updated");
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Vendor Profile & Bank Details" description="Manage contact details and settlement payout account" />

      <div className="rounded-xl border bg-card p-6 shadow-card">
        <h2 className="mb-4 font-bold text-secondary">Contact Information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <Label>Contact Email</Label>
            <Input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Contact Phone</Label>
            <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
          </div>
        </div>
        <Button
          className="mt-4"
          onClick={() => {
            void vendorService.updateProfile(vendor.id, { contactEmail, contactPhone }).then(() => {
              toast.success("Contact info saved");
            });
          }}
        >
          Save Contact Info
        </Button>
      </div>

      <div className="rounded-xl border bg-card p-6 shadow-card">
        <h2 className="mb-1 font-bold text-secondary">Settlement Bank Details</h2>
        {vendor.bankDetails ? (
          <p className="mb-4 text-xs text-muted-foreground">
            Current account: {vendor.bankDetails.bankName} · {vendor.bankDetails.accountNumberMasked} ({vendor.bankDetails.ifscCode})
          </p>
        ) : null}
        <form onSubmit={(e) => void handleSubmit(saveBank)(e)} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <Label>Account Holder Name</Label>
            <Input {...register("accountHolderName")} />
            {errors.accountHolderName ? <p className="text-xs text-destructive">{errors.accountHolderName.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label>Bank Name</Label>
            <Input {...register("bankName")} />
            {errors.bankName ? <p className="text-xs text-destructive">{errors.bankName.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label>Account Number</Label>
            <Input {...register("accountNumber")} placeholder="Enter full account number" />
            {errors.accountNumber ? <p className="text-xs text-destructive">{errors.accountNumber.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label>IFSC Code</Label>
            <Input {...register("ifscCode")} placeholder="HDFC0001234" />
            {errors.ifscCode ? <p className="text-xs text-destructive">{errors.ifscCode.message}</p> : null}
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label>UPI ID (Optional)</Label>
            <Input {...register("upiId")} />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Update Bank Details"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
