import { apiGet, apiPatch, apiPost, apiPut, isMockApiMode } from "@/lib/api";
import type {
  ApiResponse,
  User,
  Vendor,
  VendorAccountStatus,
  VendorBankDetails,
  VendorKycDocument,
  VendorKycStatus,
  VendorNotification,
  VendorSettlement,
  VendorSubOrder,
} from "@/types";
import { getMockCurrentUser, getMockDb, saveMockDb } from "./mocks/store";

export interface VendorRegisterPayload {
  fullName: string;
  email: string;
  phone: string;
  businessName: string;
  businessType: string;
  businessAddress: string;
  city: string;
  password: string;
  confirmPassword: string;
}

export interface VendorLoginResponse {
  user: User;
  vendor: Vendor | null;
  redirectTo: string;
}

export interface VendorAccountStatusResponse {
  vendorId: string;
  storeName: string;
  accountStatus: VendorAccountStatus;
  kycStatus: VendorKycStatus;
  approvalStatus: string;
  rejectionReason: string | null;
  approvedAt: string | null;
  rejectedAt: string | null;
}

export interface VendorDashboardResponse {
  vendor: Vendor;
  metrics: {
    totalProducts: number;
    activeProducts: number;
    pendingProducts: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalSalesPaise: number;
    vendorEarningsPaise: number;
    pendingSettlementsPaise: number;
    unreadNotifications: number;
  };
  recentOrders: VendorSubOrder[];
  settlements: VendorSettlement[];
}

export interface VendorKycPayload {
  storeName: string;
  businessType: string;
  panNumber: string;
  gstNumber?: string | undefined;
  address: string;
  city: string;
  storeDescription: string;
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  bankName: string;
  upiId?: string | undefined;
  kycDocuments?: VendorKycDocument[];
}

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
    businessType: string;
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
      user.role = "vendor";
      user.roles = Array.from(new Set([...user.roles, "vendor"]));
      const existing = db.vendors.find((v) => v.userId === user.id);
      if (existing) {
        saveMockDb(db);
        return existing;
      }

      const created: Vendor = {
        id: `vendor-${crypto.randomUUID().slice(0, 6)}`,
        userId: user.id,
        vendorCode: `VND-${Math.floor(2000 + Math.random() * 7999)}`,
        storeName: input.storeName,
        storeSlug: input.storeName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        businessType: input.businessType,
        storeDescription: input.storeDescription,
        logoUrl: null,
        contactEmail: input.contactEmail,
        contactPhone: input.contactPhone,
        address: input.address,
        city: input.city,
        approvalStatus: "pending_kyc",
        kycStatus: "pending_kyc",
        accountStatus: "pending_kyc",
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

  async registerVendor(payload: VendorRegisterPayload): Promise<{ user: User; vendor: Vendor }> {
    const res = await apiPost<ApiResponse<{ user: User; vendor: Vendor }>, VendorRegisterPayload>(
      "/vendors/register",
      payload,
    );
    return res.data;
  },

  async loginVendor(payload: { identifier: string; password: string }): Promise<VendorLoginResponse> {
    const res = await apiPost<ApiResponse<VendorLoginResponse>, typeof payload>("/vendors/login", payload);
    return res.data;
  },

  async getAccountStatus(): Promise<VendorAccountStatusResponse> {
    const res = await apiGet<ApiResponse<VendorAccountStatusResponse>>("/vendors/account-status");
    return res.data;
  },

  async submitKyc(payload: VendorKycPayload): Promise<Vendor> {
    const res = await apiPost<ApiResponse<Vendor>, VendorKycPayload>("/vendors/kyc/submit", payload);
    return res.data;
  },

  async resubmitKyc(payload: VendorKycPayload): Promise<Vendor> {
    const res = await apiPut<ApiResponse<Vendor>, VendorKycPayload>("/vendors/kyc/resubmit", payload);
    return res.data;
  },

  async getDashboard(): Promise<VendorDashboardResponse> {
    const res = await apiGet<ApiResponse<VendorDashboardResponse>>("/vendors/dashboard");
    return res.data;
  },

  async getNotifications(): Promise<VendorNotification[]> {
    const res = await apiGet<ApiResponse<VendorNotification[]>>("/vendors/notifications");
    return res.data;
  },

  async markNotificationsRead(payload: { id?: string; markAll?: boolean }): Promise<void> {
    await apiPatch("/vendors/notifications", payload);
  },
};
