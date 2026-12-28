import { NextResponse } from "next/server";
import { ok, requireAdmin } from "@/lib/api-helpers";
import {
  OrderModel,
  ProductModel,
  SubscriptionModel,
  UserModel,
  VendorModel,
  WithdrawalModel,
} from "@/models";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const [totalCustomers, totalVendors, totalProducts, orders, subCount, pendingWithdrawalsCount] =
    await Promise.all([
      UserModel.countDocuments({ roles: "customer" }),
      VendorModel.countDocuments(),
      ProductModel.countDocuments(),
      OrderModel.find({}, { payablePaise: 1, _id: 0 }).lean(),
      SubscriptionModel.countDocuments(),
      WithdrawalModel.countDocuments({ status: "pending" }),
    ]);

  return ok({
    totalCustomers,
    totalVendors,
    totalProducts,
    totalOrders: orders.length,
    totalSalesPaise: orders.reduce((s, o) => s + Number(o.payablePaise ?? 0), 0),
    membershipRevenuePaise: subCount * 149900,
    pendingWithdrawalsCount,
  });
}
