"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Eye, EyeOff, ShieldCheck, Store, User } from "lucide-react";
import type { z } from "zod";
import { useAppDispatch, useAuth } from "@/hooks";
import { loginUser } from "@/store/slices/authSlice";
import { fetchCart } from "@/store/slices/cartSlice";
import { loginSchema } from "@/validations/schemas";
import type { UserRole } from "@/types";
import { BrandLogo } from "@/components/common/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type LoginValues = z.infer<typeof loginSchema>;

function dashboardPathForRole(role: UserRole): string {
  if (role === "admin") return "/admin/dashboard";
  if (role === "vendor") return "/vendor/dashboard";
  return "/customer/dashboard";
}

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { loading, error: authError } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const redirectForRole = (role: UserRole) => {
    router.push(dashboardPathForRole(role));
  };

  const onSubmit = async (values: LoginValues) => {
    const res = await dispatch(loginUser(values));
    if (loginUser.fulfilled.match(res)) {
      await dispatch(fetchCart()).catch(() => { });
      toast.success(`Welcome back, ${res.payload.user.fullName}`);
      redirectForRole(res.payload.user.role);
    } else {
      toast.error(String(res.payload ?? "Sign in failed"));
    }
  };

  const handleRealDemoLogin = async (role: UserRole) => {
    const demoCredentials: Record<UserRole, { email: string; password: string }> = {
      customer: { email: "customer@bznesshub.com", password: "Customer@12345" },
      vendor: { email: "vendor@bznesshub.com", password: "Vendor@12345" },
      admin: { email: "admin@bznesshub.com", password: "Admin@12345" },
    };
    const res = await dispatch(loginUser(demoCredentials[role]));
    if (loginUser.fulfilled.match(res)) {
      await dispatch(fetchCart()).catch(() => { });
      toast.success(`Signed in as ${res.payload.user.fullName}`);
      redirectForRole(res.payload.user.role);
    } else {
      toast.error(String(res.payload ?? "Demo login failed"));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-xl sm:p-8">
        <div className="mb-6 flex justify-center">
          <BrandLogo tone="dark" />
        </div>
        <h1 className="text-center text-xl font-bold text-secondary">Sign in to Bzness Hub</h1>
        <p className="mt-1 text-center text-xs text-muted-foreground">
          Access your Customer, Vendor, or Admin account
        </p>

        {authError ? (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {authError}
            </p>
        ) : null}

                  <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="mt-5 space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="email">Email address</Label>
                      <Input id="email" type="email" placeholder="customer@bznesshub.com" {...register("email")} />
                      {errors.email ? <p className="text-xs text-destructive">{errors.email.message}</p> : null}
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
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </form>

        {process.env.NODE_ENV !== "production" ? (
          <div className="mt-6 border-t pt-5">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Role-Based Demo Sign In
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loading}
                  onClick={() => void handleRealDemoLogin("customer")}
                >
                  <User className="size-3.5" /> Customer
                </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={loading}
                    onClick={() => void handleRealDemoLogin("vendor")}
                  >
                    <Store className="size-3.5" /> Vendor
                  </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={loading}
                      onClick={() => void handleRealDemoLogin("admin")}
                    >
                      <ShieldCheck className="size-3.5" /> Admin
                    </Button>
                  </div>
                </div>
        ) : null}

                <p className="mt-6 text-center text-sm text-muted-foreground">
                  New to Bzness Hub?{" "}
                  <Link href="/register" className="font-semibold text-primary hover:underline">
                    Create an account
                  </Link>
                </p>
            </div>
          </div>
        );
}
