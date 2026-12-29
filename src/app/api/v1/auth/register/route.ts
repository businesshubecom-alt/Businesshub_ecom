import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { fail, ok, verifySameOrigin } from "@/lib/api-helpers";
import { hashPassword, issueSessionCookies, sanitizeUser } from "@/lib/server-auth";
import { UserModel, WalletModel } from "@/models";
import type { UserRole } from "@/types";

const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,72}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

export async function POST(req: Request) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  await ensureSeeded();

  const body = (await req.json()) as {
    fullName?: string;
    email?: string;
    phone?: string;
    password?: string;
    role?: string;
    referralCode?: string;
  };

  const fullName = body.fullName?.trim() ?? "";
  const email = body.email?.trim().toLowerCase() ?? "";
  const phone = body.phone?.trim() ?? "";
  const password = body.password ?? "";
  const requestedRole = body.role === "vendor" ? "vendor" : "customer";

  if (body.role === "admin") {
    return fail("Admin accounts cannot be self-registered.", 403);
  }
  if (fullName.length < 2 || fullName.length > 100) {
    return fail("Full name must be between 2 and 100 characters.", 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return fail("Enter a valid email address.", 400);
  }
  if (!PHONE_REGEX.test(phone)) {
    return fail("Enter a valid 10-digit Indian mobile number.", 400);
  }
  if (!STRONG_PASSWORD_REGEX.test(password)) {
    return fail(
      "Password must be 8-72 characters with uppercase, lowercase, number, and special character.",
      400,
    );
  }

  const exists = await UserModel.findOne({ email }).lean();
  if (exists) {
    return fail("An account with this email already exists.", 409);
  }

  const id = `user-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const codePrefix = fullName.replace(/[^a-zA-Z]/g, "").slice(0, 4).toUpperCase() || "USER";
  const referralCode = `BZH-${codePrefix}${crypto.randomInt(100, 999)}`;
  const role: UserRole = requestedRole;
  const roles: UserRole[] = role === "vendor" ? ["customer", "vendor"] : ["customer"];

  const created = await UserModel.create({
    id,
    fullName,
    email,
    phone,
    passwordHash: await hashPassword(password),
    avatarUrl: null,
    profileImage: null,
    role,
    roles,
    status: "active",
    isActive: true,
    isBlocked: false,
    referralCode,
    referredByCode: body.referralCode?.trim() || null,
    membershipActive: false,
    wishlistIds: [],
    createdAt: now,
  });

  await WalletModel.create({
    userId: id,
    customerFundedPaise: 0,
    referralRewardCreditPaise: 0,
    lockedCommissionPaise: 0,
    withdrawableCommissionPaise: 0,
    vendorEarningsPaise: 0,
    pendingSettlementsPaise: 0,
    updatedAt: now,
  });

  await issueSessionCookies(id, role);
  const safeUser = sanitizeUser(created.toObject() as unknown as Record<string, unknown>);
  return ok(safeUser, 201) satisfies NextResponse;
}
