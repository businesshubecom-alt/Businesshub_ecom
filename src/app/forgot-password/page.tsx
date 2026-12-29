"use client";

import { useState } from "react";
import Link from "next/link";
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
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async (values: ForgotValues) => {
    try {
      const res = await authService.forgotPassword(values.email);
      setSentMessage(res.message);
      toast.success("Reset instructions sent");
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
        {sentMessage ? (
          <div className="mt-4 space-y-4 text-center">
            <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">{sentMessage}</p>
            <Button asChild className="w-full">
              <Link href="/login">Back to Sign In</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Account Email</Label>
              <Input id="email" type="email" placeholder="you@example.com" {...register("email")} />
              {errors.email ? <p className="text-xs text-destructive">{errors.email.message}</p> : null}
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Sending..." : "Send Reset OTP"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              <Link href="/login" className="text-primary hover:underline">
                Return to login
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
