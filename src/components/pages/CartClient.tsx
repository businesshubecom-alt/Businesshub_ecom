"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { inr } from "@/lib/format";
import { useAction, useCart, getDemoCart, setDemoCart } from "@/lib/shop";
import { lineAvailable, lineTotal } from "@/lib/cart-utils";
import { Container, SiteLayout } from "@/components/site/SiteLayout";
import { EmptyState, PageTitle } from "@/components/site/bits";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function CartClient() {
  const { data: lines, isLoading } = useCart();
  const setQty = useAction(
    async ({ id, quantity }: { id: string; quantity: number }) => {
      const currentLines = getDemoCart();
      setDemoCart(currentLines.map((line) => (line.id === id ? { ...line, quantity } : line)));
    },
    "Cart updated",
  );
  const remove = useAction(async (id: string) => {
    setDemoCart(getDemoCart().filter((line) => line.id !== id));
  }, "Removed from cart");
  const available = lines?.filter(lineAvailable) ?? [];
  const total = available.reduce((n, l) => n + lineTotal(l), 0);
  const blocked = (lines?.length ?? 0) - available.length;

  return (
    <SiteLayout>
      <Container>
        <PageTitle title="Your cart" />
        {isLoading || !lines ? (
          <Skeleton className="h-48 w-full" />
        ) : !lines.length ? (
          <EmptyState icon={ShoppingCart} title="Your cart is empty" text="Add products from any seller and check out together.">
            <Button asChild>
              <Link href="/products">Browse products</Link>
            </Button>
          </EmptyState>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <ul className="divide-y rounded-xl border bg-card shadow-card">
              {lines.map((l) => {
                const p = l.product;
                const img = p ? [...p.images].sort((a, b) => a.sort_order - b.sort_order)[0]?.url : undefined;
                return (
                  <li key={l.id} className="flex gap-4 p-4">
                    <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                      {img ? <img src={img} alt="" className="size-full object-cover" /> : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      {p ? (
                        <Link href={`/product/${p.id}`} className="line-clamp-2 font-medium hover:underline">
                          {p.name}
                        </Link>
                      ) : (
                        <p className="font-medium">This product was removed</p>
                      )}
                      {p?.seller ? <p className="text-xs text-muted-foreground">Sold by {p.seller.store_name}</p> : null}
                      {!lineAvailable(l) ? (
                        <p className="mt-1 text-xs font-medium text-destructive">
                          {p && p.status === "approved" && p.is_active && p.stock > 0
                            ? `Only ${p.stock} left — reduce the quantity`
                            : "No longer available"}
                        </p>
                      ) : null}
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <div className="flex items-center rounded-lg border">
                          <button
                            aria-label="Decrease quantity"
                            disabled={l.quantity <= 1 || setQty.isPending}
                            onClick={() => setQty.mutate({ id: l.id, quantity: l.quantity - 1 })}
                            className="flex size-8 items-center justify-center disabled:opacity-40"
                          >
                            <Minus className="size-3.5" />
                          </button>
                          <span className="w-8 text-center text-sm font-medium">{l.quantity}</span>
                          <button
                            aria-label="Increase quantity"
                            disabled={!p || l.quantity >= Math.min(p.stock, 99) || setQty.isPending}
                            onClick={() => setQty.mutate({ id: l.id, quantity: l.quantity + 1 })}
                            className="flex size-8 items-center justify-center disabled:opacity-40"
                          >
                            <Plus className="size-3.5" />
                          </button>
                        </div>
                        <button
                          onClick={() => remove.mutate(l.id)}
                          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-4" /> Remove
                        </button>
                      </div>
                    </div>
                    <p className="shrink-0 font-semibold">{p ? inr(lineTotal(l)) : "—"}</p>
                  </li>
                );
              })}
            </ul>
            <div className="h-fit rounded-xl border bg-card p-5 shadow-card">
              <h2 className="font-semibold">Order summary</h2>
              <div className="mt-4 flex justify-between text-sm">
                <span className="text-muted-foreground">Items ({available.reduce((n, l) => n + l.quantity, 0)})</span>
                <span>{inr(total)}</span>
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span className="text-muted-foreground">Delivery</span>
                <span>Free</span>
              </div>
              <div className="mt-4 flex justify-between border-t pt-4 font-bold">
                <span>Total</span>
                <span>{inr(total)}</span>
              </div>
              {blocked > 0 ? (
                <p className="mt-3 text-xs text-destructive">Remove or fix the unavailable items to check out.</p>
              ) : null}
              {blocked > 0 || !available.length ? (
                <Button className="mt-4 w-full" disabled>
                  Proceed to checkout
                </Button>
              ) : (
                <Button asChild className="mt-4 w-full">
                  <Link href="/checkout">Proceed to checkout</Link>
                </Button>
              )}
            </div>
          </div>
        )}
      </Container>
    </SiteLayout>
  );
}
