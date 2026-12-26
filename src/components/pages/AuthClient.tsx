"use client";

import { useState, type ComponentProps, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { MailCheck } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useMe } from "@/lib/auth";
import { errMsg } from "@/lib/format";
import { Logo } from "@/components/site/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { clearDemoSession, DEMO_PASSWORD, switchDemoSession } from "@/lib/demo-session";
import { findDemoReferralCustomer, loadDemoReferralState } from "@/lib/demo-referrals";
import { registerLocalUser, signInLocalUser } from "@/lib/local-store";

const registerSchema = z
  .object({
    full_name: z.string().trim().min(2, "Enter your full name").max(100),
    email: z.string().trim().email("Enter a valid email address").max(255),
    phone: z.string().trim().regex(/^\+?[0-9]{10,13}$/, "Enter a valid phone number (10 digits)"),
    password: z.string().min(8, "Password must be at least 8 characters").max(72),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "Passwords do not match", path: ["confirm"] });

function Field({
  id,
  text,
  error,
  ...rest
}: { id: string; text: string; error?: string | undefined } & ComponentProps<typeof Input>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{text}</Label>
      <Input id={id} aria-invalid={!!error} {...rest} />
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

function SignIn() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim().toLowerCase();
    const password = String(f.get("password"));

    if (password === DEMO_PASSWORD) {
      if (email === "customer.demo@bznesshub.com") {
        await switchDemoSession(queryClient, "customer");
        toast.success("Customer demo signed in");
        router.push("/");
        return;
      }
      if (email === "seller.demo@bznesshub.com") {
        await switchDemoSession(queryClient, "seller");
        toast.success("Seller demo signed in");
        router.push("/seller");
        return;
      }
      if (email === "admin.demo@bznesshub.com") {
        await switchDemoSession(queryClient, "admin");
        toast.success("Admin demo signed in");
        router.push("/admin");
        return;
      }
    }

    setBusy(true);
    clearDemoSession();
    const user = signInLocalUser(email, password);
    setBusy(false);

    if (!user) {
      toast.error("Invalid email or password. Use a registered account or one of the demo accounts below.");
      return;
    }

    await queryClient.invalidateQueries();
    toast.success("Welcome back");
    router.push("/");
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4">
      <Field id="si-email" text="Email" name="email" type="email" required autoComplete="email" />
      <Field id="si-password" text="Password" name="password" type="password" required autoComplete="current-password" />
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

function Register({ initialReferralCode }: { initialReferralCode: string | undefined }) {
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);
  const [referralCode, setReferralCode] = useState(initialReferralCode ?? "");
  const [referralError, setReferralError] = useState<string | null>(null);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = registerSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      return;
    }
    if (referralCode.trim()) {
      try {
        const demoState = loadDemoReferralState();
        if (!findDemoReferralCustomer(demoState, referralCode)) {
          setReferralError("This DEMO referral code is not valid in this browser.");
          return;
        }
        setReferralError(null);
      } catch (error) {
        setReferralError(errMsg(error));
        return;
      }
    }
    setErrors({});
    setBusy(true);
    try {
      registerLocalUser({
        email: parsed.data.email,
        full_name: parsed.data.full_name,
        phone: parsed.data.phone,
        password: parsed.data.password,
      });
      if (referralCode.trim()) {
        toast.info("This DEMO referral code was validated locally.");
      }
      setCreatedEmail(parsed.data.email);
      toast.success("Account created — you can now sign in.");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  };

  if (createdEmail) {
    return (
      <div className="py-6 text-center">
        <MailCheck className="mx-auto size-10 text-success" />
        <h2 className="mt-3 font-semibold">Account ready</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Your local account for {createdEmail} is ready. Switch to the Sign in tab to continue.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4" noValidate>
      <Field id="r-name" text="Full name" name="full_name" autoComplete="name" error={errors["full_name"]} />
      <Field id="r-email" text="Email" name="email" type="email" autoComplete="email" error={errors["email"]} />
      <Field id="r-phone" text="Phone number" name="phone" type="tel" autoComplete="tel" error={errors["phone"]} />
      <div>
        <Field
          id="r-referral-code"
          text="Referral code (optional)"
          name="referral_code"
          value={referralCode}
          onChange={(event) => {
            setReferralCode(event.target.value);
            setReferralError(null);
          }}
          error={referralError ?? undefined}
        />
      </div>
      <Field id="r-password" text="Password" name="password" type="password" autoComplete="new-password" error={errors["password"]} />
      <Field id="r-confirm" text="Confirm password" name="confirm" type="password" autoComplete="new-password" error={errors["confirm"]} />
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}

function Forgot() {
  const [sent, setSent] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSent(true);
  };
  if (sent) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Demo mode uses local browser accounts. Use the demo accounts below or register a new local account.
      </p>
    );
  }
  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Enter your email to check local account recovery options.
      </p>
      <Field id="f-email" text="Email" name="email" type="email" required autoComplete="email" />
      <Button type="submit" className="w-full">
        Continue
      </Button>
    </form>
  );
}

export function AuthClient() {
  const { data: me } = useMe();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [initialTab] = useState(() => {
    if (typeof window === "undefined") return "signin";
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab === "signin" || tab === "register" || tab === "forgot") return tab;
    return params.get("ref") ? "register" : "signin";
  });
  const [initialRef] = useState(() => {
    if (typeof window === "undefined") return undefined;
    return new URLSearchParams(window.location.search).get("ref") ?? undefined;
  });

  const demoAccounts = [
    { role: "Customer", email: "customer.demo@bznesshub.com" },
    { role: "Seller", email: "seller.demo@bznesshub.com" },
    { role: "Admin", email: "admin.demo@bznesshub.com" },
  ];

  const signInDemo = async (role: string) => {
    const demoRole = role === "Customer" ? "customer" : role === "Seller" ? "seller" : "admin";
    await switchDemoSession(queryClient, demoRole);
    toast.success(`${role} demo signed in`);
    router.push(role === "Seller" ? "/seller" : role === "Admin" ? "/admin" : "/");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-primary to-primary/80 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-card p-6 shadow-xl sm:p-8">
        <Logo className="mb-6 justify-center" />
        {me ? (
          <div className="text-center">
            <p className="font-semibold">You're signed in as {me.email}</p>
            <Button asChild className="mt-4">
              <Link href="/">Continue shopping</Link>
            </Button>
          </div>
        ) : (
          <>
            <Tabs defaultValue={initialTab}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="signin">Sign in</TabsTrigger>
                <TabsTrigger value="register">Register</TabsTrigger>
                <TabsTrigger value="forgot">Forgot password</TabsTrigger>
              </TabsList>
              <TabsContent value="signin" className="pt-4">
                <SignIn />
              </TabsContent>
              <TabsContent value="register" className="pt-4">
                <Register initialReferralCode={initialRef} />
              </TabsContent>
              <TabsContent value="forgot" className="pt-4">
                <Forgot />
              </TabsContent>
            </Tabs>
            <div className="mt-6 border-t pt-5">
              <p className="text-sm font-semibold">Demo accounts</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Demo shortcuts open a local preview session without email confirmation.
              </p>
              <div className="mt-3 grid gap-2">
                {demoAccounts.map((account) => (
                  <Button
                    key={account.role}
                    type="button"
                    variant="outline"
                    className="justify-between"
                    onClick={() => void signInDemo(account.role)}
                  >
                    <span>{account.role} demo</span>
                    <span className="max-w-48 truncate text-xs font-normal text-muted-foreground">
                      {account.email}
                    </span>
                  </Button>
                ))}
              </div>
            </div>
          </>
        )}
        <p className="mt-6 text-center text-sm">
          <Link href="/" className="text-muted-foreground hover:underline">
            ← Back to the marketplace
          </Link>
        </p>
      </div>
    </div>
  );
}
