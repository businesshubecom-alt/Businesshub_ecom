import crypto from "node:crypto";
import { cookies } from "next/headers";
import { connectToDatabase } from "./mongodb";
import { UserModel } from "@/models";
import type { User } from "@/types";

export const SESSION_COOKIE_NAME = "bznesshub_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function secret(): string {
  return process.env.AUTH_SECRET || "bznesshub-dev-fallback-secret";
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function signSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS }),
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): string | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub?: string; exp?: number };
    if (!parsed.sub || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed.sub;
  } catch {
    return null;
  }
}

export function sanitizeUser(doc: Record<string, unknown>): User {
  return {
    id: String(doc["id"]),
    fullName: String(doc["fullName"]),
    email: String(doc["email"]),
    phone: String(doc["phone"]),
    avatarUrl: (doc["avatarUrl"] as string | null) ?? null,
    role: doc["role"] as User["role"],
    roles: (doc["roles"] as User["roles"]) ?? ["customer"],
    status: doc["status"] as User["status"],
    referralCode: String(doc["referralCode"]),
    referredByCode: (doc["referredByCode"] as string | null) ?? null,
    membershipActive: Boolean(doc["membershipActive"]),
    membershipPlanId: (doc["membershipPlanId"] as string | null) ?? null,
    membershipExpiresAt: (doc["membershipExpiresAt"] as string | null) ?? null,
    createdAt: String(doc["createdAt"]),
  };
}

export async function getSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const userId = verifySessionToken(token);
  if (!userId) return null;
  await connectToDatabase();
  const doc = await UserModel.findOne({ id: userId }).lean();
  if (!doc || doc.status !== "active") return null;
  return sanitizeUser(doc as unknown as Record<string, unknown>);
}

export async function setSessionCookie(userId: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, signSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
