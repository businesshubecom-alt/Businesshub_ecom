import { apiDelete, apiGet, apiPatch, apiPost, isMockApiMode } from "@/lib/api";
import type { ApiResponse, CartItem } from "@/types";
import { getMockDb, saveMockDb } from "./mocks/store";

export const cartService = {
  async getCart(): Promise<CartItem[]> {
    if (isMockApiMode()) {
      return getMockDb().cart;
    }
    const res = await apiGet<ApiResponse<CartItem[]>>("/cart");
    return res.data;
  },

  async addItem(item: Omit<CartItem, "id">): Promise<CartItem[]> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const existing = db.cart.find((c) => c.offerId === item.offerId && c.variantLabel === item.variantLabel);
      if (existing) {
        existing.quantity = Math.min(existing.quantity + item.quantity, existing.maxStock);
      } else {
        db.cart.push({ ...item, id: `cart-${crypto.randomUUID().slice(0, 8)}` });
      }
      saveMockDb(db);
      return db.cart;
    }
    const res = await apiPost<ApiResponse<CartItem[]>>("/cart/items", item);
    return res.data;
  },

  async updateQuantity(itemId: string, quantity: number): Promise<CartItem[]> {
    if (isMockApiMode()) {
      const db = getMockDb();
      db.cart = db.cart.map((c) =>
        c.id === itemId ? { ...c, quantity: Math.max(1, Math.min(quantity, c.maxStock)) } : c,
      );
      saveMockDb(db);
      return db.cart;
    }
    const res = await apiPatch<ApiResponse<CartItem[]>>(`/cart/items/${itemId}`, { quantity });
    return res.data;
  },

  async removeItem(itemId: string): Promise<CartItem[]> {
    if (isMockApiMode()) {
      const db = getMockDb();
      db.cart = db.cart.filter((c) => c.id !== itemId);
      saveMockDb(db);
      return db.cart;
    }
    const res = await apiDelete<ApiResponse<CartItem[]>>(`/cart/items/${itemId}`);
    return res.data;
  },

  async clear(): Promise<void> {
    if (isMockApiMode()) {
      const db = getMockDb();
      db.cart = [];
      saveMockDb(db);
      return;
    }
    await apiDelete("/cart");
  },
};
