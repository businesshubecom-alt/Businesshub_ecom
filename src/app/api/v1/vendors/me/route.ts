import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import { sanitizeVendorForClient } from "@/lib/vendor-auth";
import { VendorModel } from "@/models";

export async function GET() {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const vendor = await VendorModel.findOne({ userId: session.id }, { _id: 0 }).lean();
  return ok(vendor ? sanitizeVendorForClient(vendor as unknown as Record<string, unknown>) : null);
}
