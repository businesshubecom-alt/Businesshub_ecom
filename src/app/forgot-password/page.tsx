"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";
import { authService } from "@/services/auth.service";
import { forgotPasswordSchema } from "@/validations/schemas";
import { errMsg } from "@/utils/format";
import { BrandLogo } from "@/components/common/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ForgotValues = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const router = useRouter();
    const {
      register,
      handleSubmit,
      formState: { errors, isSubmitting },
    } = useForm<ForgotValues>({
      resolver: zodResolver(forgotPasswordSchema),
      defaultValues: { email: "", phone: "", newPassword: "", confirmPassword: "" },
    });

      const onSubmit = async (values: ForgotValues) => {
        try {
          const res = await authService.resetPassword({
            email: values.email,
            phone: values.phone,
            newPassword: values.newPassword,
          });
          toast.success(res.message);
          router.push("/login");
        } catch (error) {
          toast.error(errMsg(error));
        }
      };

      return (
        <div className="flex min-h-screen items-center justify-center bg-secondary px-4 py-10">
          <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-xl sm:p-8">
            <div className="mb-6 flex justify-center">
              <BrandLogo tone="dark" />
            </div>
            <h1 className="text-center text-xl font-bold text-secondary">Reset your password</h1>
            <p className="mt-1 text-center text-xs text-muted-foreground">
              Verify your registered email and mobile number to set a new password
            </p>

            <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Account Email</Label>
                <Input id="email" type="email" placeholder="you@example.com" {...register("email")} />
                {errors.email ? <p className="text-xs text-destructive">{errors.email.message}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Registered Mobile Number</Label>
                <Input id="phone" inputMode="numeric" placeholder="9876543210" {...register("phone")} />
                {errors.phone ? <p className="text-xs text-destructive">{errors.phone.message}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="newPassword">New Password</Label>
                <Input id="newPassword" type="password" {...register("newPassword")} />
                {errors.newPassword ? <p className="text-xs text-destructive">{errors.newPassword.message}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <Input id="confirmPassword" type="password" {...register("confirmPassword")} />
                {errors.confirmPassword ? (
                  <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>
                ) : null}
              </div>
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Updating password..." : "Update Password"}
              </Button>
            </form>

                <p className="mt-6 text-center text-sm text-muted-foreground">
                  Back to{" "}
                  <Link href="/login" className="font-semibold text-primary hover:underline">
                    Sign In
                  </Link>
                </p>
              </div>
          </div>
          );
}
