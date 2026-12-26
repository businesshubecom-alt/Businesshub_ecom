"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, MapPin, Plus, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useMe } from "@/lib/auth";
import { formValues, inr } from "@/lib/format";
import { useCart, setDemoCart } from "@/lib/shop";
import { lineAvailable, lineTotal } from "@/lib/cart-utils";
import { cn } from "@/lib/utils";
import { Container, SiteLayout } from "@/components/site/SiteLayout";
import { EmptyState, PageTitle } from "@/components/site/bits";
import { Field } from "@/components/site/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { createDemoOrder } from "@/lib/demo-orders";
import { addLocalAddress, getLocalAddresses } from "@/lib/local-store";

const addressSchema = z.object({
  full_name: z.string().min(2, "Enter the recipient's name").max(100),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number"),
  line1: z.string().min(3, "Enter the address").max(200),
  line2: z.string().max(200),
  city: z.string().min(2, "Enter the city").max(80),
  state: z.string().min(2, "Enter the state").max(80),
  pincode: z.string().regex(/^\d{6}$/, "Enter a 6-digit PIN code"),
});

function AddressForm({ onSaved, onCancel }: { onSaved: (id: string) => void; onCancel?: (() => void) | undefined }) {
  const { data: me } = useMe();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!me) return;
    const v = formValues(e.currentTarget);
    const parsed = addressSchema.safeParse({
      full_name: v("full_name"),
      phone: v("phone"),
      line1: v("line1"),
      line2: v("line2"),
      city: v("city"),
      state: v("state"),
      pincode: v("pincode"),
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const i of parsed.error.issues) next[String(i.path[0])] ??= i.message;
      setErrors(next);
      return;
    }
    setErrors({});
    setSaving(true);
    const saved = addLocalAddress(me.id, parsed.data);
    setSaving(false);
    toast.success("Address saved");
    onSaved(saved.id);
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field name="full_name" label="Full name" error={errors["full_name"]}>
        <Input id="full_name" name="full_name" defaultValue={me?.profile?.full_name ?? ""} autoComplete="name" />
      </Field>
      <Field name="phone" label="Mobile number" error={errors["phone"]}>
        <Input id="phone" name="phone" inputMode="numeric" defaultValue={me?.profile?.phone ?? ""} autoComplete="tel" />
      </Field>
      <Field name="line1" label="Address" error={errors["line1"]} className="sm:col-span-2">
        <Input id="line1" name="line1" autoComplete="address-line1" />
      </Field>
      <Field name="line2" label="Landmark (optional)" error={errors["line2"]} className="sm:col-span-2">
        <Input id="line2" name="line2" autoComplete="address-line2" />
      </Field>
      <Field name="city" label="City" error={errors["city"]}>
        <Input id="city" name="city" autoComplete="address-level2" />
      </Field>
      <Field name="state" label="State" error={errors["state"]}>
        <Input id="state" name="state" autoComplete="address-level1" />
      </Field>
      <Field name="pincode" label="PIN code" error={errors["pincode"]}>
        <Input id="pincode" name="pincode" inputMode="numeric" autoComplete="postal-code" />
      </Field>
      <div className="flex items-end gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save address"}
        </Button>
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}

export function CheckoutClient() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const router = useRouter();
  const { data: lines } = useCart();
  const { data: addresses } = useQuery({
    queryKey: ["addresses", me?.id],
    enabled: !!me,
    queryFn: async () => getLocalAddresses(me?.id ?? "demo-customer"),
  });
  const [chosen, setChosen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [placing, setPlacing] = useState(false);
  const selected = chosen ?? addresses?.[0]?.id ?? null;
  const available = lines?.filter(lineAvailable) ?? [];
  const total = available.reduce((n, l) => n + lineTotal(l), 0);
  const blocked = (lines?.length ?? 0) - available.length;

  const place = async () => {
    if (!selected) {
      toast.error("Please add a delivery address");
      return;
    }
    const address = addresses?.find((item) => item.id === selected);
    if (!address) {
      toast.error("Please select a delivery address");
      return;
    }
    setPlacing(true);
    const order = createDemoOrder(available, address);
    setPlacing(false);
    setDemoCart([]);
    toast.success("Order placed");
    await qc.invalidateQueries();
    router.push(`/orders/${order.id}`);
  };

  if (!lines || !addresses)
    return (
      <SiteLayout>
        <Container>
          <Skeleton className="h-64 w-full" />
        </Container>
      </SiteLayout>
    );
  if (!lines.length)
    return (
      <SiteLayout>
        <Container>
          <EmptyState icon={ShoppingCart} title="Your cart is empty" text="Add something to your cart before checking out.">
            <Button asChild>
              <Link href="/products">Browse products</Link>
            </Button>
          </EmptyState>
        </Container>
      </SiteLayout>
    );
  return (
    <SiteLayout>
      <Container>
        <PageTitle title="Checkout" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6">
            <section className="rounded-xl border bg-card p-5 shadow-card">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-semibold">
                  <MapPin className="size-4" /> Delivery address
                </h2>
                {addresses.length && !adding ? (
                  <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
                    <Plus /> New address
                  </Button>
                ) : null}
              </div>
              {adding || !addresses.length ? (
                <AddressForm
                  onCancel={addresses.length ? () => setAdding(false) : undefined}
                  onSaved={(id) => {
                    setChosen(id);
                    setAdding(false);
                    void qc.invalidateQueries({ queryKey: ["addresses"] });
                  }}
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {addresses.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => setChosen(a.id)}
                      aria-pressed={selected === a.id}
                      className={cn(
                        "rounded-lg border p-3 text-left text-sm",
                        selected === a.id ? "border-primary ring-2 ring-primary/20" : "hover:bg-muted",
                      )}
                    >
                      <p className="font-semibold">{a.full_name}</p>
                      <p className="text-muted-foreground">
                        {a.line1}
                        {a.line2 ? `, ${a.line2}` : ""}
                      </p>
                      <p className="text-muted-foreground">
                        {a.city}, {a.state} {a.pincode}
                      </p>
                      <p className="text-muted-foreground">{a.phone}</p>
                    </button>
                  ))}
                </div>
              )}
            </section>
            <section className="rounded-xl border bg-card p-5 shadow-card">
              <h2 className="mb-3 flex items-center gap-2 font-semibold">
                <Banknote className="size-4" /> Payment
              </h2>
              <div className="rounded-lg border border-primary p-3 text-sm ring-2 ring-primary/20">
                <p className="font-semibold">Cash on delivery</p>
                <p className="text-muted-foreground">
                  Pay when your order arrives. The order shows as paid once payment is confirmed.
                </p>
              </div>
            </section>
          </div>
          <div className="h-fit rounded-xl border bg-card p-5 shadow-card">
            <h2 className="font-semibold">Order summary</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {available.map((l) => (
                <li key={l.id} className="flex justify-between gap-3">
                  <span className="min-w-0 truncate text-muted-foreground">
                    {l.quantity} × {l.product?.name}
                  </span>
                  <span className="shrink-0">{inr(lineTotal(l))}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-between border-t pt-4 font-bold">
              <span>Total</span>
              <span>{inr(total)}</span>
            </div>
            {blocked > 0 ? (
              <p className="mt-3 text-xs text-destructive">
                Some items are unavailable.{" "}
                <Link href="/cart" className="underline">
                  Fix your cart
                </Link>{" "}
                to continue.
              </p>
            ) : null}
            <Button className="mt-4 w-full" disabled={placing || blocked > 0 || !selected} onClick={() => void place()}>
              {placing ? "Placing order…" : "Place order"}
            </Button>
          </div>
        </div>
      </Container>
    </SiteLayout>
  );
}
