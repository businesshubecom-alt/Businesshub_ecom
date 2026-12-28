"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { KeyRound, ShieldCheck, Store, User } from "lucide-react";
import { useAppDispatch, useAuth } from "@/hooks";
import { loginAsDemoRole, loginUser } from "@/store/slices/authSlice";
import { fetchCart } from "@/store/slices/cartSlice";
import { loginSchema } from "@/validations/schemas";
import type { UserRole } from "@/types";
import { BrandLogo } from "@/components/common/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import type { z } from "zod";

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { loading } = useAuth();
  const [otpEmail, setOtpEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const redirectForRole = (role: UserRole) => {
    if (role === "admin") router.push("/admin");
    else if (role === "vendor") router.push("/vendor");
    else router.push("/");
  };

  const onSubmit = async (values: LoginValues) => {
    const res = await dispatch(loginUser(values));
    if (loginUser.fulfilled.match(res)) {
      await dispatch(fetchCart());
      toast.success(`Welcome back, ${res.payload.user.fullName}`);
      redirectForRole(res.payload.user.role);
    } else {
      toast.error(String(res.payload ?? "Sign in failed"));
    }
  };

  const handleQuickRole = async (role: UserRole) => {
    const res = await dispatch(loginAsDemoRole(role));
    if (loginAsDemoRole.fulfilled.match(res)) {
      await dispatch(fetchCart());
      toast.success(`Signed in as ${res.payload.user.fullName}`);
      redirectForRole(role);
    }
  };

  const handleOtpLogin = async () => {
    if (!otpEmail.includes("@")) {
      toast.error("Enter a valid email address");
      return;
    }
    if (!otpSent) {
      setOtpSent(true);
      toast.success(`6-digit OTP sent to ${otpEmail} (mock mode: enter any 6 digits)`);
      return;
    }
    if (otpCode.length !== 6) {
      toast.error("Enter the 6-digit OTP");
      return;
    }
    const res = await dispatch(loginUser({ email: otpEmail, password: "otp-verified" }));
    if (loginUser.fulfilled.match(res)) {
      await dispatch(fetchCart());
      toast.success("OTP verified");
      redirectForRole(res.payload.user.role);
    } else {
      toast.error(String(res.payload ?? "OTP verification failed"));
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

        <Tabs defaultValue="password" className="mt-5">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="password">Password</TabsTrigger>
            <TabsTrigger value="otp">OTP Login</TabsTrigger>
          </TabsList>

          <TabsContent value="password" className="pt-4">
            <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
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
                <Input id="password" type="password" placeholder="••••••••" {...register("password")} />
                {errors.password ? <p className="text-xs text-destructive">{errors.password.message}</p> : null}
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="otp" className="space-y-4 pt-4">
            <div className="space-y-1.5">
              <Label htmlFor="otp-email">Registered Email</Label>
              <Input
                id="otp-email"
                type="email"
                value={otpEmail}
                onChange={(e) => setOtpEmail(e.target.value)}
                placeholder="customer@bznesshub.com"
              />
            </div>
            {otpSent ? (
              <div className="space-y-2">
                <Label>Enter 6-digit OTP</Label>
                <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode}>
                  <InputOTPGroup>
                    {[0, 1, 2, 3, 4, 5].map((idx) => (
                      <InputOTPSlot key={idx} index={idx} />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>
            ) : null}
            <Button type="button" className="w-full" onClick={() => void handleOtpLogin()}>
              <KeyRound className="size-4" />
              {otpSent ? "Verify OTP & Sign In" : "Send OTP"}
            </Button>
          </TabsContent>
        </Tabs>

        <div className="mt-6 border-t pt-5">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Quick Role Preview (Mock API)</p>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => void handleQuickRole("customer")}>
              <User className="size-3.5" /> Customer
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => void handleQuickRole("vendor")}>
              <Store className="size-3.5" /> Vendor
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => void handleQuickRole("admin")}>
              <ShieldCheck className="size-3.5" /> Admin
            </Button>
          </div>
        </div>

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
