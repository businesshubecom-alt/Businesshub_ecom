import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireSession: vi.fn(),
  updateUser: vi.fn(),
  upsertVendor: vi.fn(),
}));

vi.mock("@/lib/api-helpers", () => ({
  fail: (message: string, status = 400) => Response.json({ success: false, message }, { status }),
  ok: (data: unknown, status = 200) => Response.json({ success: true, data }, { status }),
  requireSession: mocks.requireSession,
  verifySameOrigin: () => null,
}));

vi.mock("@/models", () => ({
  UserModel: { updateOne: mocks.updateUser },
  VendorModel: { findOneAndUpdate: mocks.upsertVendor },
}));

import { POST } from "@/app/api/v1/vendors/apply/route";

describe("vendor application route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireSession.mockResolvedValue({
      id: "user-1",
      role: "customer",
      roles: ["customer"],
      email: "seller@example.com",
      phone: "9876543210",
    });
    mocks.upsertVendor.mockReturnValue({
      lean: () =>
        Promise.resolve({
          id: "vendor-1",
          userId: "user-1",
          storeName: "UrbanStyle",
          approvalStatus: "pending_kyc",
          kycStatus: "pending_kyc",
          accountStatus: "pending_kyc",
          kycDocuments: [],
        }),
    });
  });

  it("creates or reuses the application and grants vendor authorization", async () => {
    const response = await POST(
      new Request("http://localhost/api/v1/vendors/apply", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          storeName: "UrbanStyle",
          businessType: "Proprietorship",
          storeDescription: "Clothing and accessories",
          contactEmail: "seller@example.com",
          contactPhone: "9876543210",
          address: "22 Linking Road, Bandra West",
          city: "Mumbai",
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(mocks.upsertVendor).toHaveBeenCalledWith(
      { userId: "user-1" },
      expect.objectContaining({
        $setOnInsert: expect.objectContaining({
          storeName: "UrbanStyle",
          approvalStatus: "pending_kyc",
          accountStatus: "pending_kyc",
        }),
      }),
      expect.objectContaining({ upsert: true }),
    );
    expect(mocks.updateUser).toHaveBeenCalledWith(
      { id: "user-1" },
      {
        $set: { role: "vendor" },
        $addToSet: { roles: "vendor" },
      },
    );
  });
});
