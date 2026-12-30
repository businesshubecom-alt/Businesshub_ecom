import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { fail, ok, verifySameOrigin } from "@/lib/api-helpers";
import { hashPassword, sanitizeUser } from "@/lib/server-auth";
import { checkRateLimit, getClientIp, sanitizeVendorForClient } from "@/lib/vendor-auth";
import { NotificationModel, UserModel, VendorModel, WalletModel } from "@/models";
import { vendorRegisterSchema } from "@/validations/schemas";

export async function POST(req: Request) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const ip = getClientIp(req);
  if (!checkRateLimit(`vendor-reg:${ip}`, 10, 60_000)) {
    return fail("Too many registration attempts. Please try again in a minute.", 429);
  }

  let createdUserId: string | null = null;
  let createdVendorId: string | null = null;

  try {
    await ensureSeeded();

    const rawBody = await req.json();
    const parsed = vendorRegisterSchema.safeParse(rawBody);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? "Invalid vendor registration details", 400);
    }

    const { fullName, email, phone, businessName, businessType, businessAddress, city, password } =
      parsed.data;
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.trim();

    const duplicate = await UserModel.findOne({
      $or: [{ email: normalizedEmail }, { phone: normalizedPhone }],
    }).lean();
    if (duplicate) {
      const field =
        String(duplicate.email).toLowerCase() === normalizedEmail ? "email" : "mobile number";
      return fail(`An account with this ${field} already exists.`, 409);
    }

    const userId = `user-${crypto.randomUUID().slice(0, 8)}`;
    const vendorId = `vendor-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const codePrefix = fullName.replace(/[^a-zA-Z]/g, "").slice(0, 4).toUpperCase() || "VEND";
    const referralCode = `BZH-${codePrefix}${crypto.randomInt(100, 999)}`;
    const storeSlug =
      businessName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || `store-${crypto.randomInt(100, 999)}`;

    const userDoc = await UserModel.create({
      id: userId,
      fullName,
      email: normalizedEmail,
      phone: normalizedPhone,
      passwordHash: await hashPassword(password),
      avatarUrl: null,
      profileImage: null,
      role: "vendor",
      roles: ["customer", "vendor"],
      status: "active",
      isActive: true,
      isBlocked: false,
      referralCode,
      referredByCode: null,
      membershipActive: false,
      wishlistIds: [],
      createdAt: now,
    });
    createdUserId = userId;

    await WalletModel.create({
      userId,
      customerFundedPaise: 0,
      referralRewardCreditPaise: 0,
      lockedCommissionPaise: 0,
      withdrawableCommissionPaise: 0,
      vendorEarningsPaise: 0,
      pendingSettlementsPaise: 0,
      updatedAt: now,
    });

    const vendorDoc = await VendorModel.create({
      id: vendorId,
      userId,
      vendorCode: `VND-${crypto.randomInt(2000, 9999)}`,
      storeName: businessName,
      storeSlug,
      businessType,
      storeDescription: "",
      logoUrl: null,
      contactEmail: normalizedEmail,
      contactPhone: normalizedPhone,
      address: businessAddress,
      city,
      approvalStatus: "pending_kyc",
      kycStatus: "pending_kyc",
      accountStatus: "pending_kyc",
      kycDocuments: [],
      approvalHistory: [
        {
          action: "registered",
          status: "pending_kyc",
          reason: "Vendor account created; awaiting KYC submission.",
          adminId: null,
          timestamp: now,
        },
      ],
      ratingAvg: 0,
      totalSalesPaise: 0,
      totalOrders: 0,
      rejectionReason: null,
      createdAt: now,
      updatedAt: now,
    });
    createdVendorId = vendorId;

    await NotificationModel.create({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId,
      vendorId,
      type: "kyc",
      title: "Complete your Vendor KYC",
      message: `Welcome ${fullName}! Sign in with your email and password, then submit your KYC documents to unlock Vendor Central.`,
      isRead: false,
      createdAt: now,
    }).catch(() => {});

    return ok(
      {
        user: sanitizeUser(userDoc.toObject() as unknown as Record<string, unknown>),
        vendor: sanitizeVendorForClient(vendorDoc.toObject() as unknown as Record<string, unknown>),
      },
      201,
    ) satisfies NextResponse;
  } catch (error) {
    if (createdVendorId) {
      await VendorModel.deleteOne({ id: createdVendorId }).catch(() => {});
    }
    if (createdUserId) {
      await WalletModel.deleteOne({ userId: createdUserId }).catch(() => {});
      await UserModel.deleteOne({ id: createdUserId }).catch(() => {});
    }

    const message = error instanceof Error ? error.message : "Vendor registration failed";
    if (message.includes("E11000")) {
      return fail("An account with this email or mobile number already exists.", 409);
    }
    if (error instanceof Error && error.name === "ValidationError") {
      return fail(message, 400);
    }
    console.error("[POST /api/v1/vendors/register]", error);
    return fail("Unable to complete vendor registration. Please try again.", 500);
  }
}
