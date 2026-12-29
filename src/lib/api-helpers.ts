import { NextResponse } from "next/server";
import { ensureSeeded } from "./seed";
import { getSessionUser } from "./server-auth";
import type { User, UserRole } from "@/types";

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
