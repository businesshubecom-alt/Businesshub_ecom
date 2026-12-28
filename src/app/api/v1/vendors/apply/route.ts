import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { VendorModel } from "@/models";

export async function POST(req: Request) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const body = (await req.json()) as Record<string, string>;
  const storeName = body["storeName"] ?? "My Store";
  const created = await VendorModel.create({
    id: `vendor-${crypto.randomUUID().slice(0, 6)}`,
    userId: session.id,
    vendorCode: `VND-${Math.floor(2000 + Math.random() * 7999)}`,
    storeName,
    storeSlug: storeName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    storeDescription: body["storeDescription"] ?? "",
    logoUrl: null,
    contactEmail: body["contactEmail"] ?? session.email,
    contactPhone: body["contactPhone"] ?? session.phone,
    address: body["address"] ?? "",
    city: body["city"] ?? "",
    approvalStatus: "pending",
    accountStatus: "active",
    kycDocuments: [],
    ratingAvg: 0,
    totalSalesPaise: 0,
    totalOrders: 0,
    createdAt: new Date().toISOString(),
  });
  const { _id, ...rest } = created.toObject();
  return ok(rest, 201);
}
