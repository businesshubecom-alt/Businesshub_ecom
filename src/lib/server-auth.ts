import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { connectToDatabase } from "./mongodb";
import { RefreshTokenModel, UserModel } from "@/models";
import type { AccountStatus, User, UserRole } from "@/types";

export const SESSION_COOKIE_NAME = "bznesshub_session";
export const REFRESH_COOKIE_NAME = "bznesshub_refresh";

const ACCESS_TTL_SECONDS = 60 * 15; // 15 minutes
const REFRESH_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const BCRYPT_ROUNDS = 12;

interface JwtPayload {
  sub: string;
  role: UserRole;
  type: "access" | "refresh";
  jti?: string;
  iat: number;
  exp: number;
}

function getAccessSecret(): string {
  return process.env.JWT_ACCESS_SECRET || process.env.AUTH_SECRET || "bznesshub-dev-access-secret";
}

function getRefreshSecret(): string {
  return process.env.JWT_REFRESH_SECRET || process.env.AUTH_SECRET || "bznesshub-dev-refresh-secret";
}

function signJwt(payload: Omit<JwtPayload, "iat" | "exp">, ttlSeconds: number, secret: string): string {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify({ ...payload, iat: now, exp: now + ttlSeconds })).toString("base64url");
  const signingInput = `${header}.${body}`;
  const sig = crypto.createHmac("sha256", secret).update(signingInput).digest("base64url");
  return `${signingInput}.${sig}`;
}

function verifyJwt(token: string, expectedType: "access" | "refresh", secret: string): JwtPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  if (!header || !body || !sig) return null;

  const expectedSig = crypto.createHmac("sha256", secret).update(`${header}.${body}`).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as JwtPayload;
    if (!parsed.sub || parsed.type !== expectedType || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

function verifyLegacyScrypt(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export async function verifyPassword(
  password: string,
  hashes: Array<string | null | undefined>,
): Promise<boolean> {
  for (const hash of hashes) {
    if (!hash) continue;
    if (hash.startsWith("$2a$") || hash.startsWith("$2b$") || hash.startsWith("$2y$")) {
      if (await bcrypt.compare(password, hash)) return true;
    } else if (hash.includes(":")) {
      if (verifyLegacyScrypt(password, hash)) return true;
    }
  }
  return false;
}

export function isUserAccountActive(doc: Record<string, unknown>): boolean {
  if (doc["isBlocked"] === true) return false;
  if (doc["isActive"] === false) return false;
  const status = doc["status"] as AccountStatus | undefined;
  if (status && status !== "active") return false;
  return true;
}

export function sanitizeUser(doc: Record<string, unknown>): User {
  const id = String(doc["id"] ?? doc["_id"] ?? "");
  const role = (doc["role"] as UserRole) ?? "customer";
  const roles = Array.isArray(doc["roles"]) && doc["roles"].length > 0
    ? (doc["roles"] as UserRole[])
    : [role];
  const isBlocked = Boolean(doc["isBlocked"]);
  const isActive = doc["isActive"] !== false;
  const status =
    (doc["status"] as AccountStatus | undefined) ??
    (isBlocked ? "suspended" : isActive ? "active" : "inactive");
  const avatarUrl = (doc["avatarUrl"] as string | null) ?? (doc["profileImage"] as string | null) ?? null;

  return {
    id,
    fullName: String(doc["fullName"] ?? ""),
    email: String(doc["email"] ?? ""),
    phone: String(doc["phone"] ?? ""),
    avatarUrl,
    profileImage: avatarUrl,
    role,
    roles,
    status,
    isActive,
    isBlocked,
    referralCode: String(doc["referralCode"] ?? ""),
    referredByCode: (doc["referredByCode"] as string | null) ?? null,
    membershipActive: Boolean(doc["membershipActive"]),
    membershipPlanId: (doc["membershipPlanId"] as string | null) ?? null,
    membershipExpiresAt: (doc["membershipExpiresAt"] as string | null) ?? null,
    createdAt: doc["createdAt"] ? String(doc["createdAt"]) : new Date().toISOString(),
  };
}

export async function issueSessionCookies(userId: string, role: UserRole): Promise<void> {
  await connectToDatabase();
  const accessToken = signJwt({ sub: userId, role, type: "access" }, ACCESS_TTL_SECONDS, getAccessSecret());
  const refreshToken = signJwt(
    { sub: userId, role, type: "refresh", jti: crypto.randomUUID() },
    REFRESH_TTL_SECONDS,
    getRefreshSecret(),
  );

  await RefreshTokenModel.create({
    userId,
    tokenHash: sha256(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
    revokedAt: null,
  });

  const cookieStore = await cookies();
  const isProd = process.env.NODE_ENV === "production";

  cookieStore.set(SESSION_COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isProd,
    maxAge: ACCESS_TTL_SECONDS,
  });

  cookieStore.set(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isProd,
    maxAge: REFRESH_TTL_SECONDS,
  });
}

export async function rotateRefreshSession(): Promise<User | null> {
  const cookieStore = await cookies();
  const rawRefresh = cookieStore.get(REFRESH_COOKIE_NAME)?.value;
  if (!rawRefresh) return null;

  const payload = verifyJwt(rawRefresh, "refresh", getRefreshSecret());
  if (!payload) return null;

  await connectToDatabase();
  const tokenHash = sha256(rawRefresh);
  const tokenRecord = await RefreshTokenModel.findOne({ tokenHash });
  if (!tokenRecord || tokenRecord.revokedAt || tokenRecord.expiresAt < new Date()) {
    return null;
  }

  const userDoc = await UserModel.findOne({ id: payload.sub }).lean();
  if (!userDoc || !isUserAccountActive(userDoc as unknown as Record<string, unknown>)) {
    return null;
  }

  tokenRecord.revokedAt = new Date();
  await tokenRecord.save();

  const user = sanitizeUser(userDoc as unknown as Record<string, unknown>);
  await issueSessionCookies(user.id, user.role);
  return user;
}

export async function revokeAllUserRefreshTokens(userId: string): Promise<void> {
  await connectToDatabase();
  await RefreshTokenModel.updateMany(
    { userId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const rawRefresh = cookieStore.get(REFRESH_COOKIE_NAME)?.value;
  if (rawRefresh) {
    await connectToDatabase().catch(() => {});
    await RefreshTokenModel.updateOne(
      { tokenHash: sha256(rawRefresh), revokedAt: null },
      { $set: { revokedAt: new Date() } },
    ).catch(() => {});
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(REFRESH_COOKIE_NAME);
}

export async function getSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifyJwt(token, "access", getAccessSecret());
  if (!payload) return null;

  await connectToDatabase();
  const doc = await UserModel.findOne({ id: payload.sub }).lean();
  if (!doc || !isUserAccountActive(doc as unknown as Record<string, unknown>)) return null;
  return sanitizeUser(doc as unknown as Record<string, unknown>);
}
