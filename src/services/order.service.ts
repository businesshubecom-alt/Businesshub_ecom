import { apiGet, apiPatch, apiPost, isMockApiMode } from "@/lib/api";
import { salePrice } from "@/utils/format";
import type {
  Address,
  ApiResponse,
  CartItem,
  MasterOrder,
  OrderStatus,
  PaymentGateway,
  VendorSubOrder,
} from "@/types";
import { getMockCurrentUser, getMockDb, saveMockDb } from "./mocks/store";

export interface CheckoutPayload {
  address: Address;
  items: CartItem[];
  applyReferralCredit: boolean;
  applyWalletPaise: number;
  paymentGateway: PaymentGateway;
}

export const orderService = {
  async listMyOrders(): Promise<MasterOrder[]> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const user = getMockCurrentUser();
      if (!user) return [];
      return db.orders.filter((o) => o.customerId === user.id || o.customerId === "user-cust-1");
    }
    const res = await apiGet<ApiResponse<MasterOrder[]>>("/orders/my");
    return res.data;
  },

  async getById(id: string): Promise<MasterOrder | null> {
    if (isMockApiMode()) {
      return getMockDb().orders.find((o) => o.id === id) ?? null;
    }
    const res = await apiGet<ApiResponse<MasterOrder>>(`/orders/${id}`);
    return res.data;
  },

  async createOrder(payload: CheckoutPayload): Promise<MasterOrder> {
    if (isMockApiMode()) {
      const db = getMockDb();
      const user = getMockCurrentUser();
      if (!user) throw new Error("Please sign in to place an order.");
      const byVendor = new Map<string, CartItem[]>();
      for (const item of payload.items) {
        byVendor.set(item.vendorId, [...(byVendor.get(item.vendorId) ?? []), item]);
      }

      const orderId = `ord-${crypto.randomUUID().slice(0, 8)}`;
      const orderNumber = `BZH-2026-${Math.floor(1000 + Math.random() * 8999)}`;
      let vendorIndex = 1;
      const subOrders: VendorSubOrder[] = [];

      for (const [vendorId, vItems] of byVendor.entries()) {
        const subItems = vItems.map((ci) => {
          const unit = salePrice(ci.unitPricePaise, ci.discountPercent);
          return {
            productId: ci.productId,
            offerId: ci.offerId,
            productName: ci.productName,
            productImage: ci.productImage,
            sku: ci.offerId.toUpperCase(),
            ...(ci.variantLabel ? { variantLabel: ci.variantLabel } : {}),
            unitPricePaise: unit,
            quantity: ci.quantity,
            lineTotalPaise: unit * ci.quantity,
          };
        });
        const subtotalPaise = subItems.reduce((s, i) => s + i.lineTotalPaise, 0);
        const deliveryChargePaise = Math.max(...vItems.map((i) => i.deliveryChargePaise));
        subOrders.push({
          id: `sub-${orderId}-${vendorIndex}`,
          masterOrderId: orderId,
          subOrderNumber: `${orderNumber}-V${vendorIndex}`,
          vendorId,
          vendorName: vItems[0]?.vendorName ?? vendorId,
          status: "placed",
          items: subItems,
          subtotalPaise,
          deliveryChargePaise,
          totalPaise: subtotalPaise + deliveryChargePaise,
          updatedAt: new Date().toISOString(),
        });
        vendorIndex += 1;
      }

      const subtotalPaise = subOrders.reduce((s, so) => s + so.subtotalPaise, 0);
      const deliveryTotalPaise = subOrders.reduce((s, so) => s + so.deliveryChargePaise, 0);
      const referralCreditAppliedPaise = payload.applyReferralCredit ? 5000 : 0;
      const payablePaise = Math.max(
        0,
        subtotalPaise + deliveryTotalPaise - referralCreditAppliedPaise - payload.applyWalletPaise,
      );

      const order: MasterOrder = {
        id: orderId,
        orderNumber,
        customerId: user.id,
        customerName: user.fullName,
        address: payload.address,
        subOrders,
        subtotalPaise,
        deliveryTotalPaise,
        discountPaise: 0,
        referralCreditAppliedPaise,
        walletAppliedPaise: payload.applyWalletPaise,
        payablePaise,
        paymentGateway: payload.paymentGateway,
        paymentStatus: payload.paymentGateway === "cod" ? "pending" : "mock_pending",
        status: "placed",
        createdAt: new Date().toISOString(),
      };

      db.orders.unshift(order);
      db.cart = [];
      saveMockDb(db);
      return order;
    }
    const res = await apiPost<ApiResponse<MasterOrder>>("/orders", payload);
    return res.data;
  },

  async listVendorSubOrders(vendorId: string): Promise<VendorSubOrder[]> {
    if (isMockApiMode()) {
      return getMockDb().orders.flatMap((o) => o.subOrders.filter((s) => s.vendorId === vendorId));
    }
    const res = await apiGet<ApiResponse<VendorSubOrder[]>>(`/vendors/${vendorId}/orders`);
    return res.data;
  },

  async updateSubOrderStatus(
    subOrderId: string,
    patch: { status: OrderStatus; carrier?: string; trackingNumber?: string; returnReason?: string },
  ): Promise<VendorSubOrder> {
    if (isMockApiMode()) {
      const db = getMockDb();
      let updated: VendorSubOrder | null = null;
      db.orders = db.orders.map((order) => {
        const subOrders = order.subOrders.map((sub) => {
          if (sub.id !== subOrderId) return sub;
          updated = { ...sub, ...patch, updatedAt: new Date().toISOString() };
          return updated;
        });
        return { ...order, subOrders, status: subOrders[0]?.status ?? order.status };
      });
      saveMockDb(db);
      if (!updated) throw new Error("Sub-order not found");
      return updated;
    }
    const res = await apiPatch<ApiResponse<VendorSubOrder>>(`/orders/sub-orders/${subOrderId}`, patch);
    return res.data;
  },
};
