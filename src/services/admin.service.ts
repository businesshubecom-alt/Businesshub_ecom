import { apiDelete, apiGet, apiPatch, apiPost, isMockApiMode } from "@/lib/api";
import type {
  AccountStatus,
  AdvertisementBanner,
  ApiResponse,
  DailyContest,
  MasterOrder,
  MasterProduct,
  PromoBanner,
  User,
  UserRole,
  Vendor,
  VendorApprovalStatus,
} from "@/types";
import { getMockDb, saveMockDb } from "./mocks/store";

export interface AdminOverviewStats {
  totalCustomers: number;
  totalVendors: number;
  totalProducts: number;
  totalOrders: number;
  totalSalesPaise: number;
  membershipRevenuePaise: number;
  pendingWithdrawalsCount: number;
}

export interface AdminBannersResponse {
  heroBanners: PromoBanner[];
  adBanners: AdvertisementBanner[];
}

export const adminService = {
  async getOverviewStats(): Promise<AdminOverviewStats> {
    if (isMockApiMode()) {
      const db = getMockDb();
      return {
        totalCustomers: db.users.filter((u) => u.roles.includes("customer")).length,
        totalVendors: db.vendors.length,
        totalProducts: db.products.length,
        totalOrders: db.orders.length,
        totalSalesPaise: db.orders.reduce((s, o) => s + o.payablePaise, 0),
        membershipRevenuePaise: db.subscriptions.length * 149900,
        pendingWithdrawalsCount: db.withdrawals.filter((w) => w.status === "pending").length,
      };
    }
    const res = await apiGet<ApiResponse<AdminOverviewStats>>("/admin/overview");
    return res.data;
  },

  async listUsers(): Promise<User[]> {
    if (isMockApiMode()) return getMockDb().users;
    const res = await apiGet<ApiResponse<User[]>>("/admin/users");
    return res.data;
  },

  async updateUser(id: string, patch: { status?: AccountStatus; role?: UserRole }): Promise<User> {
    if (isMockApiMode()) {
      const db = getMockDb();
      let updated: User | null = null;
      db.users = db.users.map((u) => {
        if (u.id !== id) return u;
        updated = {
          ...u,
          ...(patch.status ? { status: patch.status } : {}),
          ...(patch.role ? { role: patch.role, roles: [patch.role] } : {}),
        };
        return updated;
      });
      saveMockDb(db);
      if (!updated) throw new Error("User not found");
      return updated;
    }
    const res = await apiPatch<ApiResponse<User>>(`/admin/users/${id}`, patch);
    return res.data;
  },

  async listVendors(): Promise<Vendor[]> {
    if (isMockApiMode()) return getMockDb().vendors;
    const res = await apiGet<ApiResponse<Vendor[]>>("/admin/vendors");
    return res.data;
  },

  async reviewVendor(id: string, approvalStatus: VendorApprovalStatus, rejectionReason?: string): Promise<Vendor> {
    if (isMockApiMode()) {
      const db = getMockDb();
      let updated: Vendor | null = null;
      db.vendors = db.vendors.map((v) => {
        if (v.id !== id) return v;
        updated = {
          ...v,
          approvalStatus,
          rejectionReason: rejectionReason ?? null,
          kycDocuments:
            approvalStatus === "approved"
              ? v.kycDocuments.map((d) => ({ ...d, verified: true }))
              : v.kycDocuments,
        };
        return updated;
      });
      saveMockDb(db);
      if (!updated) throw new Error("Vendor not found");
      return updated;
    }
    const res = await apiPatch<ApiResponse<Vendor>>(`/admin/vendors/${id}/review`, { approvalStatus, rejectionReason });
    return res.data;
  },

  async approveVendor(id: string): Promise<Vendor> {
    const res = await apiPatch<ApiResponse<Vendor>>(`/admin/vendors/${id}/approve`);
    return res.data;
  },

  async rejectVendor(id: string, reason: string): Promise<Vendor> {
    const res = await apiPatch<ApiResponse<Vendor>>(`/admin/vendors/${id}/reject`, { reason });
    return res.data;
  },

  async suspendVendor(id: string, suspend: boolean, reason?: string): Promise<Vendor> {
    const res = await apiPatch<ApiResponse<Vendor>>(`/admin/vendors/${id}/suspend`, { suspend, reason });
    return res.data;
  },

  async listAllProducts(): Promise<MasterProduct[]> {
    if (isMockApiMode()) return getMockDb().products;
    const res = await apiGet<ApiResponse<MasterProduct[]>>("/admin/products");
    return res.data;
  },

  async moderateProduct(id: string, approvalStatus: "approved" | "rejected"): Promise<MasterProduct> {
    if (isMockApiMode()) {
      const db = getMockDb();
      let updated: MasterProduct | null = null;
      db.products = db.products.map((p) => {
        if (p.id !== id) return p;
        updated = {
          ...p,
          approvalStatus,
          offers: p.offers.map((o) => ({ ...o, status: approvalStatus })),
        };
        return updated;
      });
      saveMockDb(db);
      if (!updated) throw new Error("Product not found");
      return updated;
    }
    const res = await apiPatch<ApiResponse<MasterProduct>>(`/admin/products/${id}/moderate`, { approvalStatus });
    return res.data;
  },

  async listAllOrders(): Promise<MasterOrder[]> {
    if (isMockApiMode()) return getMockDb().orders;
    const res = await apiGet<ApiResponse<MasterOrder[]>>("/admin/orders");
    return res.data;
  },

  async listContests(): Promise<DailyContest[]> {
    if (isMockApiMode()) return getMockDb().contests;
    const res = await apiGet<ApiResponse<DailyContest[]>>("/admin/contests");
    return res.data;
  },

  async createContest(
    input: Omit<DailyContest, "id" | "participantsCount" | "status" | "prizeDistributionStatus">,
  ): Promise<DailyContest> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const created: DailyContest = {
        ...input,
        id: `contest-${crypto.randomUUID().slice(0, 6)}`,
        status: "active",
        participantsCount: 0,
        prizeDistributionStatus: "pending",
      };
      db.contests.unshift(created);
      saveMockDb(db);
      return created;
    }
    const res = await apiPost<ApiResponse<DailyContest>>("/admin/contests", input);
    return res.data;
  },

  async finalizeContestWinner(
    contestId: string,
    winnerName: string,
    prizeDistributionStatus: "pending" | "distributed",
  ): Promise<DailyContest> {
    if (isMockApiMode()) {
      const db = getMockDb();
      let updated: DailyContest | null = null;
      db.contests = db.contests.map((c) => {
        if (c.id !== contestId) return c;
        updated = {
          ...c,
          status: "completed",
          winnerUserId: "user-cust-1",
          winnerName,
          prizeDistributionStatus,
        };
        return updated;
      });
      saveMockDb(db);
      if (!updated) throw new Error("Contest not found");
      return updated;
    }
    const res = await apiPatch<ApiResponse<DailyContest>>(`/admin/contests/${contestId}/winner`, {
      winnerName,
      prizeDistributionStatus,
    });
    return res.data;
  },

  async listBanners(): Promise<AdminBannersResponse> {
    if (isMockApiMode()) {
      const db = getMockDb();
      return {
        heroBanners: [...db.promoBanners].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
        adBanners: [...db.adBanners].sort((a, b) => a.sortOrder - b.sortOrder),
      };
    }
    const res = await apiGet<ApiResponse<AdminBannersResponse>>("/admin/banners");
    return res.data;
  },

  async createHeroBanner(input: Omit<PromoBanner, "id">): Promise<PromoBanner> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const created: PromoBanner = { ...input, id: `banner-${crypto.randomUUID().slice(0, 6)}` };
      db.promoBanners.push(created);
      saveMockDb(db);
      return created;
    }
    const res = await apiPost<ApiResponse<PromoBanner>>("/admin/banners", { kind: "hero", ...input });
    return res.data;
  },

  async updateHeroBanner(id: string, patch: Partial<Omit<PromoBanner, "id">>): Promise<PromoBanner> {
    if (isMockApiMode()) {
      const db = getMockDb();
      let updated: PromoBanner | null = null;
      db.promoBanners = db.promoBanners.map((b) => {
        if (b.id !== id) return b;
        updated = { ...b, ...patch };
        return updated;
      });
      saveMockDb(db);
      if (!updated) throw new Error("Hero banner not found");
      return updated;
    }
    const res = await apiPatch<ApiResponse<PromoBanner>>(`/admin/banners/${id}`, { kind: "hero", ...patch });
    return res.data;
  },

  async deleteHeroBanner(id: string): Promise<void> {
    if (isMockApiMode()) {
      const db = getMockDb();
      db.promoBanners = db.promoBanners.filter((b) => b.id !== id);
      saveMockDb(db);
      return;
    }
    await apiDelete<ApiResponse<{ deleted: boolean; id: string }>>(`/admin/banners/${id}?kind=hero`);
  },

  async createAdBanner(input: Omit<AdvertisementBanner, "id">): Promise<AdvertisementBanner> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const created: AdvertisementBanner = { ...input, id: `ad-${crypto.randomUUID().slice(0, 6)}` };
      db.adBanners.push(created);
      saveMockDb(db);
      return created;
    }
    const res = await apiPost<ApiResponse<AdvertisementBanner>>("/admin/banners", { kind: "ad", ...input });
    return res.data;
  },

  async updateAdBanner(
    id: string,
    patch: Partial<Omit<AdvertisementBanner, "id">>,
  ): Promise<AdvertisementBanner> {
    if (isMockApiMode()) {
      const db = getMockDb();
      let updated: AdvertisementBanner | null = null;
      db.adBanners = db.adBanners.map((b) => {
        if (b.id !== id) return b;
        updated = { ...b, ...patch };
        return updated;
      });
      saveMockDb(db);
      if (!updated) throw new Error("Advertisement banner not found");
      return updated;
    }
    const res = await apiPatch<ApiResponse<AdvertisementBanner>>(`/admin/banners/${id}`, {
      kind: "ad",
      ...patch,
    });
    return res.data;
  },

  async deleteAdBanner(id: string): Promise<void> {
    if (isMockApiMode()) {
      const db = getMockDb();
      db.adBanners = db.adBanners.filter((b) => b.id !== id);
      saveMockDb(db);
      return;
    }
    await apiDelete<ApiResponse<{ deleted: boolean; id: string }>>(`/admin/banners/${id}?kind=ad`);
  },
};
