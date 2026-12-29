"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import type { z } from "zod";
import { useAppDispatch } from "@/hooks";
import { vendorService } from "@/services/vendor.service";
import { setAuthUser } from "@/store/slices/authSlice";
import { vendorLoginSchema } from "@/validations/schemas";
import { errMsg } from "@/utils/format";
import { BrandLogo } from "@/components/common/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type VendorLoginValues = z.infer<typeof vendorLoginSchema>;

export default function VendorLoginPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<VendorLoginValues>({
    resolver: zodResolver(vendorLoginSchema),
    defaultValues: { identifier: "", password: "" },
  });

  useEffect(() => {
    const emailParam = new URLSearchParams(window.location.search).get("email");
    if (emailParam) setValue("identifier", emailParam);
  }, [setValue]);

  const onSubmit = async (values: VendorLoginValues) => {
    setBusy(true);
    try {
      const res = await vendorService.loginVendor(values);
      dispatch(setAuthUser(res.user));
      toast.success(`Welcome back, ${res.user.fullName}`);
      router.push(res.redirectTo);
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-xl sm:p-8">
        <div className="mb-6 flex justify-center">
          <BrandLogo tone="dark" />
        </div>
        <h1 className="text-center text-xl font-bold text-secondary">Vendor Central Sign In</h1>
        <p className="mt-1 text-center text-xs text-muted-foreground">
          Sign in with your registered email or mobile number
        </p>

        <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="identifier">Email or Mobile Number</Label>
            <Input id="identifier" placeholder="store@example.com or 9876543210" {...register("identifier")} />
            {errors.identifier ? <p className="text-xs text-destructive">{errors.identifier.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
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
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Signing in..." : "Sign In to Vendor Central"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          New vendor?{" "}
          <Link href="/vendor/register" className="font-semibold text-primary hover:underline">
            Register your store
          </Link>
        </p>
      </div>
    </div>
  );
}
