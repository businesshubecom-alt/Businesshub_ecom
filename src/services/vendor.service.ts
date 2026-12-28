import { apiGet, apiPatch, apiPost, isMockApiMode } from "@/lib/api";
import type { ApiResponse, Vendor, VendorBankDetails, VendorSettlement } from "@/types";
import { getMockCurrentUser, getMockDb, saveMockDb } from "./mocks/store";

export const vendorService = {
  async listPublic(): Promise<Vendor[]> {
    if (isMockApiMode()) {
      return getMockDb().vendors.filter((v) => v.approvalStatus === "approved" && v.accountStatus === "active");
    }
    const res = await apiGet<ApiResponse<Vendor[]>>("/vendors");
    return res.data;
  },

  async getMyVendorProfile(): Promise<Vendor | null> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const user = getMockCurrentUser();
      if (!user) return null;
      return db.vendors.find((v) => v.userId === user.id) ?? (user.role === "vendor" ? db.vendors[0] ?? null : null);
    }
    const res = await apiGet<ApiResponse<Vendor | null>>("/vendors/me");
    return res.data;
  },

  async updateProfile(
    vendorId: string,
    patch: Partial<Pick<Vendor, "storeName" | "storeDescription" | "logoUrl" | "contactEmail" | "contactPhone" | "address" | "city">>,
  ): Promise<Vendor> {
    if (isMockApiMode()) {
      const db = getMockDb();
      let updated: Vendor | null = null;
      db.vendors = db.vendors.map((v) => {
        if (v.id !== vendorId) return v;
        updated = { ...v, ...patch };
        return updated;
      });
      saveMockDb(db);
      if (!updated) throw new Error("Vendor not found");
      return updated;
    }
    const res = await apiPatch<ApiResponse<Vendor>>(`/vendors/${vendorId}`, patch);
    return res.data;
  },

  async updateBankDetails(vendorId: string, bankDetails: VendorBankDetails): Promise<Vendor> {
    if (isMockApiMode()) {
      const db = getMockDb();
      let updated: Vendor | null = null;
      db.vendors = db.vendors.map((v) => {
        if (v.id !== vendorId) return v;
        updated = { ...v, bankDetails };
        return updated;
      });
      saveMockDb(db);
      if (!updated) throw new Error("Vendor not found");
      return updated;
    }
    const res = await apiPost<ApiResponse<Vendor>>(`/vendors/${vendorId}/bank-details`, bankDetails);
    return res.data;
  },

  async getSettlements(vendorId: string): Promise<VendorSettlement[]> {
    if (isMockApiMode()) {
      return getMockDb().settlements.filter((s) => s.vendorId === vendorId);
    }
    const res = await apiGet<ApiResponse<VendorSettlement[]>>(`/vendors/${vendorId}/settlements`);
    return res.data;
  },

  async applyAsVendor(input: {
    storeName: string;
    storeDescription: string;
    contactEmail: string;
    contactPhone: string;
    address: string;
    city: string;
  }): Promise<Vendor> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const user = getMockCurrentUser();
      if (!user) throw new Error("Please sign in first");
      const created: Vendor = {
        id: `vendor-${crypto.randomUUID().slice(0, 6)}`,
        userId: user.id,
        vendorCode: `VND-${Math.floor(2000 + Math.random() * 7999)}`,
        storeName: input.storeName,
        storeSlug: input.storeName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        storeDescription: input.storeDescription,
        logoUrl: null,
        contactEmail: input.contactEmail,
        contactPhone: input.contactPhone,
        address: input.address,
        city: input.city,
        approvalStatus: "pending",
        accountStatus: "active",
        kycDocuments: [],
        ratingAvg: 0,
        totalSalesPaise: 0,
        totalOrders: 0,
        createdAt: new Date().toISOString(),
      };
      db.vendors.unshift(created);
      saveMockDb(db);
      return created;
    }
    const res = await apiPost<ApiResponse<Vendor>>("/vendors/apply", input);
    return res.data;
  },
};
