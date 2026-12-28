import { NextResponse } from "next/server";
import { ensureSeeded } from "./seed";
import { getSessionUser } from "./server-auth";
import type { User } from "@/types";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

export async function requireSession(): Promise<User | NextResponse> {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return fail("Authentication required", 401);
  return user;
}

export async function requireAdmin(): Promise<User | NextResponse> {
  const user = await requireSession();
  if (user instanceof NextResponse) return user;
  if (user.role !== "admin" && !user.roles.includes("admin")) {
    return fail("Admin authorization required", 403);
  }
  return user;
}
