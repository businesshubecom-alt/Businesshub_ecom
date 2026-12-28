import crypto from "node:crypto";
import { ensureSeeded } from "@/lib/seed";
import { hashPassword } from "@/lib/server-auth";
import { fail, ok } from "@/lib/api-helpers";
import { UserModel, WalletModel } from "@/models";

export async function POST(req: Request) {
  await ensureSeeded();
  const body = (await req.json()) as {
    fullName?: string;
    email?: string;
    phone?: string;
    password?: string;
    referralCode?: string;
  };
  const email = body.email?.trim().toLowerCase() ?? "";
  const fullName = body.fullName?.trim() ?? "";
  const phone = body.phone?.trim() ?? "";
  const password = body.password ?? "";

  if (!fullName || !email || !phone || password.length < 8) {
    return fail("Invalid registration details", 400);
  }
  const exists = await UserModel.findOne({ email }).lean();
  if (exists) return fail("An account with this email already exists.", 409);

  const id = `user-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const codePrefix = fullName.replace(/[^a-zA-Z]/g, "").slice(0, 4).toUpperCase() || "USER";
  const referralCode = `BZH-${codePrefix}${Math.floor(10 + Math.random() * 89)}`;

  await UserModel.create({
    id,
    fullName,
    email,
    phone,
    passwordHash: hashPassword(password),
    avatarUrl: null,
    role: "customer",
    roles: ["customer"],
    status: "active",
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

  return ok({ requiresOtp: true, email }, 201);
}
