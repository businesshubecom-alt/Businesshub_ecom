import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireSession, verifySameOrigin } from "@/lib/api-helpers";
import { sanitizeVendorForClient } from "@/lib/vendor-auth";
import { UserModel, VendorModel } from "@/models";
import { vendorApplicationSchema } from "@/validations/schemas";

export async function POST(req: Request) {
  const csrfError = verifySameOrigin(req);
  if (csrfError) return csrfError;

  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const parsed = vendorApplicationSchema.safeParse(await req.json());
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid vendor application details", 400);
  }

  const application = parsed.data;
  const now = new Date().toISOString();
  const vendor = await VendorModel.findOneAndUpdate(
    { userId: session.id },
    {
      $setOnInsert: {
        id: `vendor-${crypto.randomUUID().slice(0, 8)}`,
        userId: session.id,
        vendorCode: `VND-${crypto.randomInt(2000, 9999)}`,
        storeName: application.storeName,
        storeSlug:
          application.storeName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || `store-${crypto.randomInt(100, 999)}`,
        businessType: application.businessType,
        storeDescription: application.storeDescription,
        logoUrl: null,
        contactEmail: application.contactEmail,
        contactPhone: application.contactPhone,
        address: application.address,
        city: application.city,
        approvalStatus: "pending_kyc",
        kycStatus: "pending_kyc",
        accountStatus: "pending_kyc",
        kycDocuments: [],
        approvalHistory: [
          {
            action: "application_started",
            status: "pending_kyc",
            reason: "Customer started vendor onboarding and is completing KYC.",
            adminId: null,
            timestamp: now,
          },
        ],
        ratingAvg: 0,
        totalSalesPaise: 0,
        totalOrders: 0,
        createdAt: now,
        updatedAt: now,
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true, projection: { _id: 0 } },
  ).lean();

  if (!vendor) return fail("Unable to create vendor application", 500);

  await UserModel.updateOne(
    { id: session.id },
    {
      ...(session.role === "admin" || session.roles.includes("admin")
        ? {}
        : { $set: { role: "vendor" } }),
      $addToSet: { roles: "vendor" },
    },
  );

  return ok(sanitizeVendorForClient(vendor as unknown as Record<string, unknown>));
}
