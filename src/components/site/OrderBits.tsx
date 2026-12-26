"use client";

import { ArrowUpRight, Check, Truck } from "lucide-react";
import Link from "next/link";
import { ORDER_STEPS, type OrderWithItems } from "@/lib/account";
import { fmtDate, inr, label } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ProductThumbnail, StatusBadge } from "./bits";

export function OrderTracker({ status }: { status: string }) {
  if (status === "cancelled") return <StatusBadge status="cancelled" />;
  const at = ORDER_STEPS.indexOf(status as (typeof ORDER_STEPS)[number]);
  return (
    <ol className="grid grid-cols-4 gap-1">
      {ORDER_STEPS.map((s, i) => (
        <li key={s} className="text-center">
          <div className="flex items-center">
            <span className={cn("h-1 flex-1 rounded", i === 0 ? "bg-transparent" : i <= at ? "bg-success" : "bg-border")} />
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                i <= at ? "bg-success text-primary-foreground" : "bg-muted text-muted-foreground",
              )}
            >
              {i <= at ? <Check className="size-4" /> : i + 1}
            </span>
            <span className={cn("h-1 flex-1 rounded", i === ORDER_STEPS.length - 1 ? "bg-transparent" : i < at ? "bg-success" : "bg-border")} />
          </div>
          <p className={cn("mt-1.5 text-xs", i <= at ? "font-semibold" : "text-muted-foreground")}>{label(s)}</p>
        </li>
      ))}
    </ol>
  );
}

export function OrderCard({ order }: { order: OrderWithItems }) {
  return (
    <Link
      href={`/orders/${order.id}`}
      className="group block rounded-2xl border bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-md sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold tracking-tight">Order {order.order_number}</p>
          <p className="mt-1 text-xs text-muted-foreground">Placed {fmtDate(order.created_at)}</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <StatusBadge status={order.status} />
          <p className="font-bold tracking-tight">{inr(order.total_paise)}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <div className="flex shrink-0 -space-x-3">
          {order.items.slice(0, 3).map((item) => (
            <ProductThumbnail
              key={item.id}
              src={item.product_image}
              alt={item.product_name}
              className="size-12 rounded-xl border-2 border-card shadow-sm"
            />
          ))}
          {order.items.length > 3 ? (
            <span className="flex size-12 items-center justify-center rounded-xl border-2 border-card bg-muted text-xs font-semibold text-muted-foreground">
              +{order.items.length - 3}
            </span>
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{order.items.length} {order.items.length === 1 ? "item" : "items"}</p>
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
            {order.items.map((item) => `${item.quantity} × ${item.product_name}`).join(", ")}
          </p>
          {order.items.some((item) => item.tracking_number) ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-info">
              <Truck className="size-3.5" />
              {order.items.find((item) => item.tracking_number)?.carrier ?? "Shipment"} · {order.items.find((item) => item.tracking_number)?.tracking_number}
            </p>
          ) : null}
        </div>
        <ArrowUpRight className="hidden size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary sm:block" />
      </div>
    </Link>
  );
}
