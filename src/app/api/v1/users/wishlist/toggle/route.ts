import { NextResponse } from "next/server";
import { fail, ok, requireSession } from "@/lib/api-helpers";
import { UserModel } from "@/models";

export async function POST(req: Request) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const body = (await req.json()) as { productId?: string };
  if (!body.productId) return fail("productId is required", 400);
  const doc = await UserModel.findOne({ id: session.id });
  if (!doc) return fail("User not found", 404);
  const list = doc.wishlistIds ?? [];
  const exists = list.includes(body.productId);
  doc.wishlistIds = exists ? list.filter((id: string) => id !== body.productId) : [...list, body.productId];
  await doc.save();
  return ok(doc.wishlistIds);
}
