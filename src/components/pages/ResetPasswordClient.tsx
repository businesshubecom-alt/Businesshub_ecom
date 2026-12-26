"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Logo } from "@/components/site/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getActiveLocalUser, updateLocalUserPassword } from "@/lib/local-store";

export function ResetPasswordClient() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setReady(Boolean(getActiveLocalUser()));
  }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    if (password !== String(f.get("confirm"))) {
      toast.error("Passwords do not match");
      return;
    }
    setBusy(true);
    const updated = updateLocalUserPassword(password);
    setBusy(false);
    if (!updated) {
      toast.error("No active local account session found.");
      return;
    }
    toast.success("Your password has been updated");
    router.push("/");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-primary to-primary/80 px-4">
      <div className="w-full max-w-md rounded-2xl bg-card p-8 shadow-xl">
        <Logo className="mb-6 justify-center" />
        <h1 className="text-lg font-semibold">Set a new password</h1>
        {ready ? (
          <form onSubmit={(e) => void submit(e)} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="password">New password</Label>
              <Input id="password" name="password" type="password" required autoComplete="new-password" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm">Confirm new password</Label>
              <Input id="confirm" name="confirm" type="password" required autoComplete="new-password" />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              Update password
            </Button>
          </form>
        ) : (
          <div className="mt-3 space-y-4">
            <p className="text-sm text-muted-foreground">
              Sign in with a local account to change its password, or use one of the demo accounts on the sign-in page.
            </p>
            <Button asChild variant="outline" className="w-full">
              <Link href="/auth">Back to sign in</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
