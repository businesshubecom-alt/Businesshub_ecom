import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { AddressModel } from "@/models";

export async function GET() {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const docs = await AddressModel.find({ userId: session.id }, { _id: 0 }).lean();
  return ok(docs);
}

export async function POST(req: Request) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const body = (await req.json()) as Record<string, unknown>;
  const count = await AddressModel.countDocuments({ userId: session.id });
  const created = await AddressModel.create({
    id: `addr-${crypto.randomUUID().slice(0, 8)}`,
    userId: session.id,
    fullName: String(body["fullName"] ?? ""),
    phone: String(body["phone"] ?? ""),
    line1: String(body["line1"] ?? ""),
    line2: String(body["line2"] ?? ""),
    city: String(body["city"] ?? ""),
    state: String(body["state"] ?? ""),
    pincode: String(body["pincode"] ?? ""),
    isDefault: count === 0,
  });
  const plain = created.toObject();
  const { _id, ...rest } = plain;
  return ok(rest, 201);
}
