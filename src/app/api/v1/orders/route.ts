import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { fail, ok, requireSession } from "@/lib/api-helpers";
import { CartModel, OrderModel, WalletModel, WalletTransactionModel } from "@/models";
import { salePrice } from "@/utils/format";
import type { Address, CartItem, MasterOrder, PaymentGateway, VendorSubOrder } from "@/types";

export async function POST(req: Request) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const body = (await req.json()) as {
    address: Address;
    items: CartItem[];
    applyReferralCredit: boolean;
    applyWalletPaise: number;
    paymentGateway: PaymentGateway;
  };
  if (!body.items?.length) return fail("Cart is empty", 400);

  const byVendor = new Map<string, CartItem[]>();
  for (const item of body.items) {
    byVendor.set(item.vendorId, [...(byVendor.get(item.vendorId) ?? []), item]);
  }

  const orderId = `ord-${crypto.randomUUID().slice(0, 8)}`;
  const orderNumber = `BZH-2026-${Math.floor(1000 + Math.random() * 8999)}`;
  const subOrders: VendorSubOrder[] = [];
  let idx = 1;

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
      id: `sub-${orderId}-${idx}`,
      masterOrderId: orderId,
      subOrderNumber: `${orderNumber}-V${idx}`,
      vendorId,
      vendorName: vItems[0]?.vendorName ?? vendorId,
      status: "placed",
      items: subItems,
      subtotalPaise,
      deliveryChargePaise,
      totalPaise: subtotalPaise + deliveryChargePaise,
      updatedAt: new Date().toISOString(),
    });
    idx += 1;
  }

  let referralCreditAppliedPaise = 0;
  if (body.applyReferralCredit) {
    const wallet = await WalletModel.findOne({ userId: session.id });
    if (wallet && wallet.referralRewardCreditPaise >= 5000) {
      referralCreditAppliedPaise = 5000;
      wallet.referralRewardCreditPaise -= 5000;
      wallet.updatedAt = new Date().toISOString();
      await wallet.save();
      await WalletTransactionModel.create({
        id: `wtx-${crypto.randomUUID().slice(0, 8)}`,
        userId: session.id,
        bucket: "referralReward",
        type: "debit",
        amountPaise: 5000,
        description: `Applied ₹50 restricted referral credit on ${orderNumber}`,
        referenceId: orderNumber,
        status: "completed",
        createdAt: new Date().toISOString(),
      });
    }
  }

  const subtotalPaise = subOrders.reduce((s, so) => s + so.subtotalPaise, 0);
  const deliveryTotalPaise = subOrders.reduce((s, so) => s + so.deliveryChargePaise, 0);
  const payablePaise = Math.max(
    0,
    subtotalPaise + deliveryTotalPaise - referralCreditAppliedPaise - Number(body.applyWalletPaise ?? 0),
  );

  const orderPayload: MasterOrder = {
    id: orderId,
    orderNumber,
    customerId: session.id,
    customerName: session.fullName,
    address: body.address,
    subOrders,
    subtotalPaise,
    deliveryTotalPaise,
    discountPaise: 0,
    referralCreditAppliedPaise,
    walletAppliedPaise: Number(body.applyWalletPaise ?? 0),
    payablePaise,
    paymentGateway: body.paymentGateway,
    paymentStatus: body.paymentGateway === "cod" ? "pending" : "mock_pending",
    status: "placed",
    createdAt: new Date().toISOString(),
  };

  await OrderModel.create(orderPayload);
  await CartModel.findOneAndUpdate({ userId: session.id }, { $set: { items: [] } }, { upsert: true });

  return ok(orderPayload, 201);
}
