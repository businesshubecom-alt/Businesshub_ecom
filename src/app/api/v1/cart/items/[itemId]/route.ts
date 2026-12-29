import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { CartModel } from "@/models";
import type { CartItem } from "@/types";

export async function PATCH(req: Request, { params }: { params: Promise<{ itemId: string }> }) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const { itemId } = await params;
  const body = (await req.json()) as { quantity?: number };
  const doc = await CartModel.findOne({ userId: session.id });
  const items = ((doc?.items ?? []) as CartItem[]).map((c) =>
    c.id === itemId ? { ...c, quantity: Math.max(1, Math.min(Number(body.quantity ?? 1), c.maxStock)) } : c,
  );
  await CartModel.findOneAndUpdate({ userId: session.id }, { $set: { items } }, { upsert: true });
  return ok(items);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ itemId: string }> }) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const { itemId } = await params;
  const doc = await CartModel.findOne({ userId: session.id });
  const items = ((doc?.items ?? []) as CartItem[]).filter((c) => c.id !== itemId);
  await CartModel.findOneAndUpdate({ userId: session.id }, { $set: { items } }, { upsert: true });
  return ok(items);
}
