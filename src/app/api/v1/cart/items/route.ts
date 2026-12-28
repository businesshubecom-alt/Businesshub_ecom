import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { CartModel } from "@/models";
import type { CartItem } from "@/types";

export async function POST(req: Request) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const item = (await req.json()) as Omit<CartItem, "id">;
  const doc = await CartModel.findOne({ userId: session.id });
  const items = ((doc?.items ?? []) as CartItem[]);
  const existing = items.find((c) => c.offerId === item.offerId && c.variantLabel === item.variantLabel);
  if (existing) {
    existing.quantity = Math.min(existing.quantity + item.quantity, existing.maxStock);
  } else {
    items.push({ ...item, id: `cart-${crypto.randomUUID().slice(0, 8)}` });
  }
  await CartModel.findOneAndUpdate(
    { userId: session.id },
    { $set: { items } },
    { upsert: true, new: true },
  );
  return ok(items);
}
