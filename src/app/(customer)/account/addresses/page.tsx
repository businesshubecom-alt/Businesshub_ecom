"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { z } from "zod";
import { userService } from "@/services/user.service";
import { addressSchema } from "@/validations/schemas";
import type { Address } from "@/types";
import { errMsg } from "@/utils/format";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState, LoadingSkeleton, PageHeader } from "@/components/common/States";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AddressValues = z.infer<typeof addressSchema>;

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
  });

  useEffect(() => {
    void userService.getAddresses().then((list) => {
      setAddresses(list);
      setLoading(false);
    });
  }, []);

  const onAdd = async (values: AddressValues) => {
    try {
      const created = await userService.addAddress({
        fullName: values.fullName,
        phone: values.phone,
        line1: values.line1,
        line2: values.line2 ?? "",
        city: values.city,
        state: values.state,
        pincode: values.pincode,
      });
      setAddresses((prev) => [created, ...prev]);
      reset();
      setOpen(false);
      toast.success("Address added");
    } catch (error) {
      toast.error(errMsg(error));
    }
  };

  const onDelete = async (id: string) => {
    await userService.deleteAddress(id);
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    toast.success("Address removed");
  };

  return (
    <div>
      <PageHeader
        title="Saved Addresses"
        description="Manage delivery addresses for multi-vendor checkouts"
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="size-4" /> Add Address
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Delivery Address</DialogTitle></DialogHeader>
              <form onSubmit={(e) => void handleSubmit(onAdd)(e)} className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1"><Label>Full Name</Label><Input {...register("fullName")} />{errors.fullName ? <p className="text-xs text-destructive">{errors.fullName.message}</p> : null}</div>
                <div className="space-y-1"><Label>Phone</Label><Input {...register("phone")} />{errors.phone ? <p className="text-xs text-destructive">{errors.phone.message}</p> : null}</div>
                <div className="space-y-1 sm:col-span-2"><Label>Address Line 1</Label><Input {...register("line1")} />{errors.line1 ? <p className="text-xs text-destructive">{errors.line1.message}</p> : null}</div>
                <div className="space-y-1 sm:col-span-2"><Label>Landmark</Label><Input {...register("line2")} /></div>
                <div className="space-y-1"><Label>City</Label><Input {...register("city")} />{errors.city ? <p className="text-xs text-destructive">{errors.city.message}</p> : null}</div>
                <div className="space-y-1"><Label>State</Label><Input {...register("state")} />{errors.state ? <p className="text-xs text-destructive">{errors.state.message}</p> : null}</div>
                <div className="space-y-1"><Label>PIN Code</Label><Input {...register("pincode")} />{errors.pincode ? <p className="text-xs text-destructive">{errors.pincode.message}</p> : null}</div>
                <div className="flex items-end"><Button type="submit" className="w-full" disabled={isSubmitting}>Save</Button></div>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : addresses.length === 0 ? (
        <EmptyState icon={MapPin} title="No saved addresses" description="Add an address for faster checkout." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <div key={addr.id} className="flex flex-col justify-between rounded-xl border bg-card p-5 shadow-card">
              <div>
                <p className="font-bold text-secondary">{addr.fullName}</p>
                <p className="mt-1 text-sm text-muted-foreground">{addr.line1}{addr.line2 ? `, ${addr.line2}` : ""}</p>
                <p className="text-sm text-muted-foreground">{addr.city}, {addr.state} - {addr.pincode}</p>
                <p className="mt-1 text-xs font-medium">{addr.phone}</p>
              </div>
              <div className="mt-4 flex justify-end">
                <ConfirmDialog title="Remove address?" description="This address will be deleted from your address book." onConfirm={() => void onDelete(addr.id)}>
                  <Button size="sm" variant="ghost" className="text-destructive">
                    <Trash2 className="size-4" /> Remove
                  </Button>
                </ConfirmDialog>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
