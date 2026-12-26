"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site/SiteLayout";
import { PageTitle } from "@/components/site/bits";
import { Button } from "@/components/ui/button";
import { DEMO_PASSWORD as SHARED_DEMO_PASSWORD, switchDemoSession } from "@/lib/demo-session";

const DEMO_PASSWORD = SHARED_DEMO_PASSWORD;

const accounts = [
  { role: "Customer", email: "customer.demo@bznesshub.com", destination: "/" },
  { role: "Seller", email: "seller.demo@bznesshub.com", destination: "/seller" },
  { role: "Admin", email: "admin.demo@bznesshub.com", destination: "/admin" },
] as const;

export function DemoClient() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const signIn = async (role: (typeof accounts)[number]["role"], destination: string) => {
    const demoRole = role === "Customer" ? "customer" : role === "Seller" ? "seller" : "admin";
    await switchDemoSession(queryClient, demoRole);
    toast.success(`${role} demo signed in`);
    router.push(destination);
  };

  return (
    <SiteLayout>
      <div className="mx-auto max-w-3xl px-4 py-10">
        <PageTitle title="Bznesshub demo accounts" text="Open an instant demo session for each role." />
        <div className="grid gap-4 sm:grid-cols-3">
          {accounts.map((account) => (
            <section key={account.role} className="rounded-xl border bg-card p-5 shadow-card">
              <h2 className="font-semibold">{account.role}</h2>
              <p className="mt-2 break-all text-xs text-muted-foreground">{account.email}</p>
              <p className="mt-2 break-all text-xs text-muted-foreground">{DEMO_PASSWORD}</p>
              <Button className="mt-4 w-full" onClick={() => void signIn(account.role, account.destination)}>
                Sign in as {account.role}
              </Button>
            </section>
          ))}
        </div>
        <div className="mt-6 text-center">
          <Button asChild variant="outline">
            <Link href="/auth">Open normal sign-in page</Link>
          </Button>
        </div>
      </div>
    </SiteLayout>
  );
}
