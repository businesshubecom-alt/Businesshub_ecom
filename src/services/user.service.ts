import { apiDelete, apiGet, apiPatch, apiPost, isMockApiMode } from "@/lib/api";
import type { Address, ApiResponse, User } from "@/types";
import { getMockCurrentUser, getMockDb, saveMockDb } from "./mocks/store";

export const userService = {
  async updateProfile(patch: Partial<Pick<User, "fullName" | "phone" | "avatarUrl">>): Promise<User> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const current = getMockCurrentUser();
      if (!current) throw new Error("Please sign in");
      const updated = { ...current, ...patch };
      db.users = db.users.map((u) => (u.id === current.id ? updated : u));
      saveMockDb(db);
      return updated;
    }
    const res = await apiPatch<ApiResponse<User>>("/users/profile", patch);
    return res.data;
  },

  async getAddresses(): Promise<Address[]> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const current = getMockCurrentUser();
      if (!current) return [];
      return db.addresses.filter((a) => a.userId === current.id || a.userId === "user-cust-1");
    }
    const res = await apiGet<ApiResponse<Address[]>>("/users/addresses");
    return res.data;
  },

  async addAddress(input: Omit<Address, "id" | "userId" | "isDefault">): Promise<Address> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const current = getMockCurrentUser();
      if (!current) throw new Error("Please sign in");
      const addr: Address = {
        ...input,
        id: `addr-${crypto.randomUUID().slice(0, 8)}`,
        userId: current.id,
        isDefault: db.addresses.length === 0,
      };
      db.addresses.unshift(addr);
      saveMockDb(db);
      return addr;
    }
    const res = await apiPost<ApiResponse<Address>>("/users/addresses", input);
    return res.data;
  },

  async deleteAddress(id: string): Promise<void> {
    if (isMockApiMode()) {
      const db = getMockDb();
      db.addresses = db.addresses.filter((a) => a.id !== id);
      saveMockDb(db);
      return;
    }
    await apiDelete(`/users/addresses/${id}`);
  },

  async getWishlistIds(): Promise<string[]> {
    if (isMockApiMode()) {
      return getMockDb().wishlistIds;
    }
    const res = await apiGet<ApiResponse<string[]>>("/users/wishlist");
    return res.data;
  },

  async toggleWishlist(productId: string): Promise<string[]> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const exists = db.wishlistIds.includes(productId);
      db.wishlistIds = exists ? db.wishlistIds.filter((id) => id !== productId) : [...db.wishlistIds, productId];
      saveMockDb(db);
      return db.wishlistIds;
    }
    const res = await apiPost<ApiResponse<string[]>>("/users/wishlist/toggle", { productId });
    return res.data;
  },
};
