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
import { registerUser } from "@/store/slices/authSlice";
import { fetchCart } from "@/store/slices/cartSlice";
import { registerSchema } from "@/validations/schemas";
import { BrandLogo } from "@/components/common/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      role: "customer",
      referralCode: "",
      password: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref");
    if (ref) setValue("referralCode", ref);
  }, [setValue]);

  const onSubmit = async (values: RegisterValues) => {
    setBusy(true);
    try {
      const res = await dispatch(
        registerUser({
          fullName: values.fullName,
          email: values.email,
          phone: values.phone,
          role: values.role,
          password: values.password,
          ...(values.referralCode ? { referralCode: values.referralCode } : {}),
        }),
      );
        if (registerUser.fulfilled.match(res)) {
          await dispatch(fetchCart()).catch(() => { });
          toast.success(`Account created! Welcome, ${res.payload.user.fullName}`);
          router.push(res.payload.user.role === "vendor" ? "/vendor/dashboard" : "/customer/dashboard");
        } else {
          toast.error(String(res.payload ?? "Registration failed"));
        }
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
          <h1 className="text-center text-xl font-bold text-secondary">Create your Bzness Hub account</h1>
          <p className="mt-1 text-center text-xs text-muted-foreground">
            Register as a Customer or Vendor
          </p>

        <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="mt-5 space-y-3.5">
                <div className="space-y-1">
                  <Label htmlFor="role">Account Type</Label>
                  <Select
                    value={watch("role")}
                    onValueChange={(v) => setValue("role", v as "customer" | "vendor")}
                  >
                  <SelectTrigger id="role"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="customer">Customer</SelectItem>
                    <SelectItem value="vendor">Vendor</SelectItem>
                  </SelectContent>
                </Select>
            </div>
          <div className="space-y-1">
            <Label htmlFor="fullName">Full Name</Label>
            <Input id="fullName" {...register("fullName")} />
            {errors.fullName ? <p className="text-xs text-destructive">{errors.fullName.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...register("email")} />
            {errors.email ? <p className="text-xs text-destructive">{errors.email.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="phone">Mobile Number</Label>
            <Input id="phone" inputMode="numeric" placeholder="9876543210" {...register("phone")} />
            {errors.phone ? <p className="text-xs text-destructive">{errors.phone.message}</p> : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="referralCode">Referral Code (Optional)</Label>
            <Input id="referralCode" placeholder="e.g. BZH-AARAV50" {...register("referralCode")} />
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
            {errors.confirmPassword ? <p className="text-xs text-destructive">{errors.confirmPassword.message}</p> : null}
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Creating account..." : "Create Account"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div >
  );
}
