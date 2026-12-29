"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import type { z } from "zod";
import { vendorService } from "@/services/vendor.service";
import { VENDOR_BUSINESS_TYPES, vendorRegisterSchema } from "@/validations/schemas";
import { errMsg } from "@/utils/format";
import { BrandLogo } from "@/components/common/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type VendorRegisterValues = z.infer<typeof vendorRegisterSchema>;

export default function VendorRegisterPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<VendorRegisterValues>({
    resolver: zodResolver(vendorRegisterSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      businessName: "",
      businessType: "Proprietorship",
      businessAddress: "",
      city: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: VendorRegisterValues) => {
    setBusy(true);
    try {
      const res = await vendorService.registerVendor(values);
      toast.success("Vendor account created! Sign in with your email/mobile and password.");
      router.push(`/vendor/login?email=${encodeURIComponent(res.user.email)}`);
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary px-4 py-10">
      <div className="w-full max-w-xl rounded-2xl border bg-card p-6 shadow-xl sm:p-8">
        <div className="mb-5 flex justify-center">
          <BrandLogo tone="dark" />
        </div>
        <h1 className="text-center text-xl font-bold text-secondary">Vendor Registration</h1>
        <p className="mt-1 text-center text-xs text-muted-foreground">
          Register your business account, then sign in to submit KYC for Admin approval
        </p>

        <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="mt-5 grid gap-3.5 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="fullName">Full Name</Label>
            <Input id="fullName" placeholder="Priya Verma" {...register("fullName")} />
            {errors.fullName ? <p className="text-xs text-destructive">{errors.fullName.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="phone">Mobile Number</Label>
            <Input id="phone" inputMode="numeric" placeholder="9876543210" {...register("phone")} />
            {errors.phone ? <p className="text-xs text-destructive">{errors.phone.message}</p> : null}
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="email">Email Address</Label>
            <Input id="email" type="email" placeholder="store@example.com" {...register("email")} />
            {errors.email ? <p className="text-xs text-destructive">{errors.email.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="businessName">Business / Store Name</Label>
            <Input id="businessName" placeholder="UrbanStyle India" {...register("businessName")} />
            {errors.businessName ? <p className="text-xs text-destructive">{errors.businessName.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="businessType">Business Type</Label>
            <Select
              value={watch("businessType")}
              onValueChange={(v) => setValue("businessType", v as VendorRegisterValues["businessType"])}
            >
              <SelectTrigger id="businessType"><SelectValue /></SelectTrigger>
              <SelectContent>
                {VENDOR_BUSINESS_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.businessType ? <p className="text-xs text-destructive">{errors.businessType.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="city">City</Label>
            <Input id="city" placeholder="Mumbai" {...register("city")} />
            {errors.city ? <p className="text-xs text-destructive">{errors.city.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="businessAddress">Business Address</Label>
            <Input id="businessAddress" placeholder="Plot 18, Electronics Complex" {...register("businessAddress")} />
            {errors.businessAddress ? (
              <p className="text-xs text-destructive">{errors.businessAddress.message}</p>
            ) : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Min 8 chars, upper, lower, number, symbol"
                className="pr-10"
                {...register("password")}
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-secondary"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {errors.password ? <p className="text-xs text-destructive">{errors.password.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <Input id="confirmPassword" type={showPassword ? "text" : "password"} {...register("confirmPassword")} />
            {errors.confirmPassword ? (
              <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>
            ) : null}
          </div>
          <div className="pt-1 sm:col-span-2">
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Creating vendor account..." : "Register Vendor Account"}
            </Button>
          </div>
        </form>

        <p className="mt-5 text-center text-sm text-muted-foreground">
          Already registered?{" "}
          <Link href="/vendor/login" className="font-semibold text-primary hover:underline">
            Vendor Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
