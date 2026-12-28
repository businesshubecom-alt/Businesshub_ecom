import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireSession } from "@/lib/api-helpers";
import { ProductModel } from "@/models";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const { id } = await params;
  const body = (await req.json()) as { rating?: number; comment?: string };
  const product = await ProductModel.findOne({ id });
  if (!product) return fail("Product not found", 404);

  const review = {
    id: `rev-${crypto.randomUUID().slice(0, 8)}`,
    productId: id,
    userId: session.id,
    reviewerName: session.fullName,
    rating: Number(body.rating ?? 5),
    comment: String(body.comment ?? "").trim(),
    createdAt: new Date().toISOString(),
  };

  product.reviews = [review, ...(product.reviews ?? [])];
  product.ratingCount = (product.ratingCount ?? 0) + 1;
  await product.save();
  return ok(review, 201);
}
