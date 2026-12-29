"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";
import { useAppDispatch } from "@/hooks";
import { authService } from "@/services/auth.service";
import { hydrateSession } from "@/store/slices/authSlice";
import { registerSchema } from "@/validations/schemas";
import { errMsg } from "@/utils/format";
import { BrandLogo } from "@/components/common/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [step, setStep] = useState<"form" | "otp">("form");
  const [pendingEmail, setPendingEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);

  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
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
      const res = await authService.register({
        fullName: values.fullName,
        email: values.email,
        phone: values.phone,
        password: values.password,
        ...(values.referralCode ? { referralCode: values.referralCode } : {}),
      });
      setPendingEmail(res.email);
      setStep("otp");
      toast.success("Account created! Enter the 6-digit OTP to verify.");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async () => {
    if (otp.length !== 6) {
      toast.error("Please enter the 6-digit OTP");
      return;
    }
    setBusy(true);
    try {
      await authService.verifyOtp({ email: pendingEmail, otp });
      await dispatch(hydrateSession());
      toast.success("Email & phone verified! Welcome to Bzness Hub.");
      router.push("/");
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

        {step === "form" ? (
          <>
            <h1 className="text-center text-xl font-bold text-secondary">Create your Bzness Hub account</h1>
            <p className="mt-1 text-center text-xs text-muted-foreground">
              Enter a referral code if invited by a partner
            </p>
            <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="mt-5 space-y-3.5">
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
                <Input id="password" type="password" {...register("password")} />
                {errors.password ? <p className="text-xs text-destructive">{errors.password.message}</p> : null}
              </div>
              <div className="space-y-1">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input id="confirmPassword" type="password" {...register("confirmPassword")} />
                {errors.confirmPassword ? <p className="text-xs text-destructive">{errors.confirmPassword.message}</p> : null}
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Creating account..." : "Register & Send OTP"}
              </Button>
            </form>
          </>
        ) : (
          <div className="space-y-4 text-center">
            <h1 className="text-xl font-bold text-secondary">Verify OTP</h1>
            <p className="text-sm text-muted-foreground">
              Enter the 6-digit verification code sent to <strong>{pendingEmail}</strong>.
            </p>
            <div className="flex justify-center py-2">
              <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map((idx) => (
                    <InputOTPSlot key={idx} index={idx} />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>
            <Button type="button" className="w-full" disabled={busy} onClick={() => void verifyOtp()}>
              {busy ? "Verifying..." : "Verify & Continue"}
            </Button>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
