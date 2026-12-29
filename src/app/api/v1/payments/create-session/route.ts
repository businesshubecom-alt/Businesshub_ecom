import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";
import type { PaymentGateway } from "@/types";

export async function POST(req: Request) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const body = (await req.json()) as { orderId: string; gateway: PaymentGateway; amountPaise: number };
  return ok({
    gateway: body.gateway,
    gatewayOrderId: `gw_${body.orderId}`,
    amountPaise: body.amountPaise,
    currency: "INR",
    ...(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ? { keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID } : {}),
  });
}
