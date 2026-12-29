import { NextResponse } from "next/server";
import { ensureSeeded } from "./seed";
import { getSessionUser } from "./server-auth";
import { isVendorApprovedAndActive, normalizeVendorAccountStatus } from "./vendor-auth";
import { VendorModel } from "@/models";
import type { User, UserRole } from "@/types";

export interface AuthenticatedVendorContext {
  user: User;
  vendor: Record<string, unknown>;
  vendorId: string;
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

export function verifySameOrigin(req: Request): NextResponse | null {
  const origin = req.headers.get("origin");
  if (!origin) return null;
  try {
    const requestHost = req.headers.get("host");
    const originHost = new URL(origin).host;
    if (requestHost && originHost !== requestHost) {
      return fail("Cross-origin request rejected", 403);
    }
  } catch {
    return fail("Invalid request origin", 403);
  }
  return null;
}

export async function requireSession(): Promise<User | NextResponse> {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return fail("Authentication required", 401);
  return user;
}

export async function requireRole(role: UserRole): Promise<User | NextResponse> {
  const user = await requireSession();
  if (user instanceof NextResponse) return user;
  if (user.role !== role && !user.roles.includes(role)) {
    return fail(`${role} authorization required`, 403);
  }
  return user;
}

export async function requireAdmin(): Promise<User | NextResponse> {
  return requireRole("admin");
}

export async function requireVendor(): Promise<AuthenticatedVendorContext | NextResponse> {
  const user = await requireRole("vendor");
  if (user instanceof NextResponse) return user;

  const vendorDoc = await VendorModel.findOne({ userId: user.id }).lean();
  if (!vendorDoc) {
    return fail("Vendor profile not found. Please complete vendor onboarding.", 404);
  }
  const vendor = vendorDoc as unknown as Record<string, unknown>;
  return { user, vendor, vendorId: String(vendor["id"]) };
}

export async function requireActiveVendor(): Promise<AuthenticatedVendorContext | NextResponse> {
  const ctx = await requireVendor();
  if (ctx instanceof NextResponse) return ctx;
  const status = normalizeVendorAccountStatus(ctx.vendor);
  if (status === "suspended" || status === "inactive") {
    return fail(`Vendor account is ${status}. Protected operations are blocked.`, 403);
  }
  return ctx;
}

export async function requireApprovedVendor(): Promise<AuthenticatedVendorContext | NextResponse> {
  const ctx = await requireActiveVendor();
  if (ctx instanceof NextResponse) return ctx;
  if (!isVendorApprovedAndActive(ctx.vendor)) {
    const status = normalizeVendorAccountStatus(ctx.vendor);
    return fail(`Vendor account is "${status}". Admin approval is required for this action.`, 403);
  }
  return ctx;
}
