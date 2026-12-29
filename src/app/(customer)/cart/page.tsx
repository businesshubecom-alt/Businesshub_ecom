"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingCart, Store, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/hooks";
import { removeCartItem, updateCartQty } from "@/store/slices/cartSlice";
import type { CartItem } from "@/types";
import { inr, salePrice } from "@/utils/format";
import { EmptyState, PageHeader } from "@/components/common/States";
import { Button } from "@/components/ui/button";

export default function CartPage() {
  const dispatch = useAppDispatch();
  const items = useAppSelector((s) => s.cart.items);

  // Group items by vendor to clearly display vendor-wise subtotals & shipping charges
  const vendorGroups = Array.from(
    items.reduce((map, item) => {
      const group = map.get(item.vendorId) ?? {
        vendorId: item.vendorId,
        vendorName: item.vendorName,
        items: [] as CartItem[],
      };
      group.items.push(item);
      map.set(item.vendorId, group);
      return map;
    }, new Map<string, { vendorId: string; vendorName: string; items: CartItem[] }>()).values(),
  );

  const subtotalPaise = items.reduce(
    (sum, i) => sum + salePrice(i.unitPricePaise, i.discountPercent) * i.quantity,
    0,
  );
  const deliveryTotalPaise = vendorGroups.reduce(
    (sum, g) => sum + Math.max(...g.items.map((i) => i.deliveryChargePaise)),
    0,
  );
  const totalPaise = subtotalPaise + deliveryTotalPaise;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <PageHeader
        title="Shopping Cart"
        description={`Multi-vendor cart across ${vendorGroups.length} vendor${vendorGroups.length === 1 ? "" : "s"}`}
      />

      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          description="Browse verified multi-vendor offers and add items to your cart."
          action={<Button asChild><Link href="/products">Browse Catalogue</Link></Button>}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            {vendorGroups.map((group) => {
              const vendorDelivery = Math.max(...group.items.map((i) => i.deliveryChargePaise));
              return (
                <section key={group.vendorId} className="overflow-hidden rounded-xl border bg-card shadow-card">
                  <div className="flex items-center justify-between border-b bg-muted/40 px-4 py-2.5 text-sm">
                    <span className="inline-flex items-center gap-2 font-semibold text-secondary">
                      <Store className="size-4 text-primary" /> {group.vendorName}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Delivery: {vendorDelivery === 0 ? "Free" : inr(vendorDelivery)}
                    </span>
                  </div>
                  <ul className="divide-y">
                    {group.items.map((item) => {
                      const unit = salePrice(item.unitPricePaise, item.discountPercent);
                      return (
                        <li key={item.id} className="flex gap-4 p-4">
                          <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                            {item.productImage ? (
                              <img src={item.productImage} alt="" className="size-full object-cover" />
                            ) : null}
                          </div>
                          <div className="min-w-0 flex-1">
                            <Link href={`/product/${item.productId}`} className="font-semibold text-secondary hover:text-primary">
                              {item.productName}
                            </Link>
                            {item.variantLabel ? (
                              <p className="text-xs text-muted-foreground">Variant: {item.variantLabel}</p>
                            ) : null}
                            <div className="mt-2 flex flex-wrap items-center gap-3">
                              <div className="flex items-center rounded-lg border">
                                <button
                                  type="button"
                                  aria-label="Decrease quantity"
                                  disabled={item.quantity <= 1}
                                  onClick={() => void dispatch(updateCartQty({ itemId: item.id, quantity: item.quantity - 1 }))}
                                  className="flex size-8 items-center justify-center disabled:opacity-40"
                                >
                                  <Minus className="size-3.5" />
                                </button>
                                <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                                <button
                                  type="button"
                                  aria-label="Increase quantity"
                                  disabled={item.quantity >= item.maxStock}
                                  onClick={() => void dispatch(updateCartQty({ itemId: item.id, quantity: item.quantity + 1 }))}
                                  className="flex size-8 items-center justify-center disabled:opacity-40"
                                >
                                  <Plus className="size-3.5" />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  void dispatch(removeCartItem(item.id));
                                  toast.success("Item removed");
                                }}
                                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="size-3.5" /> Remove
                              </button>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-bold text-secondary">{inr(unit * item.quantity)}</p>
                            {item.discountPercent > 0 ? (
                              <p className="text-xs text-muted-foreground line-through">
                                {inr(item.unitPricePaise * item.quantity)}
                              </p>
                            ) : null}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>

          <aside className="h-fit rounded-xl border bg-card p-5 shadow-card">
            <h2 className="font-bold text-secondary">Order Summary</h2>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Items subtotal</span>
                <span>{inr(subtotalPaise)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Vendor delivery charges</span>
                <span>{deliveryTotalPaise === 0 ? "Free" : inr(deliveryTotalPaise)}</span>
              </div>
            </div>
            <div className="mt-4 flex justify-between border-t pt-4 text-base font-extrabold text-secondary">
              <span>Total</span>
              <span>{inr(totalPaise)}</span>
            </div>
            <Button asChild className="mt-5 w-full">
              <Link href="/checkout">Proceed to Checkout</Link>
            </Button>
          </aside>
        </div>
      )}
    </div>
  );
}
