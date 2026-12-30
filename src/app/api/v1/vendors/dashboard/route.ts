import { NextResponse } from "next/server";
import { ok, requireApprovedVendor } from "@/lib/api-helpers";
import { sanitizeVendorForClient } from "@/lib/vendor-auth";
import { NotificationModel, OrderModel, ProductModel, SettlementModel, WalletModel } from "@/models";
import type { MasterOrder, MasterProduct, VendorSettlement } from "@/types";

export async function GET() {
  const ctx = await requireApprovedVendor();
  if (ctx instanceof NextResponse) return ctx;

  const [products, orders, settlements, wallet, unreadNotifications] = await Promise.all([
    ProductModel.find({ "offers.vendorId": ctx.vendorId }, { _id: 0 }).lean() as unknown as Promise<MasterProduct[]>,
    OrderModel.find({ "subOrders.vendorId": ctx.vendorId }, { _id: 0 }).lean() as unknown as Promise<MasterOrder[]>,
    SettlementModel.find({ vendorId: ctx.vendorId }, { _id: 0 }).lean() as unknown as Promise<VendorSettlement[]>,
    WalletModel.findOne({ userId: ctx.user.id }, { _id: 0 }).lean(),
    NotificationModel.countDocuments({ userId: ctx.user.id, isRead: false }),
  ]);

  const subOrders = orders.flatMap((o) => o.subOrders.filter((s) => s.vendorId === ctx.vendorId));
  const pendingOrders = subOrders.filter((s) =>
    ["pending", "confirmed", "packed", "shipped"].includes(s.status),
  ).length;
  const completedOrders = subOrders.filter((s) => s.status === "delivered").length;

  const activeProducts = products.filter((p) => p.approvalStatus === "approved").length;
  const pendingProducts = products.filter((p) => p.approvalStatus === "pending").length;
  const totalSalesPaise = subOrders
    .filter((s) => s.status !== "cancelled" && s.status !== "returned")
    .reduce((sum, s) => sum + s.totalPaise, 0);
  const pendingSettlementsPaise = settlements
    .filter((s) => s.status === "pending")
    .reduce((sum, s) => sum + s.netAmountPaise, 0);

  return ok({
    vendor: sanitizeVendorForClient(ctx.vendor),
    metrics: {
      totalProducts: products.length,
      activeProducts,
      pendingProducts,
      totalOrders: subOrders.length,
      pendingOrders,
      completedOrders,
      totalSalesPaise,
      vendorEarningsPaise: Number((wallet as Record<string, unknown> | null)?.["vendorEarningsPaise"] ?? 0),
      pendingSettlementsPaise,
      unreadNotifications,
    },
    recentOrders: subOrders.slice(0, 5),
    settlements,
  });
}
