import { NextResponse } from "next/server";
import { ok, requireSession } from "@/lib/api-helpers";

export async function POST(req: Request) {
  const session = await requireSession();
  if (session instanceof NextResponse) return session;
  const body = (await req.json()) as { amountPaise?: number };
  const amount = Number(body.amountPaise ?? 0);
  return ok({
    status: "requires_gateway",
    message: `Top-up session for ₹${(amount / 100).toFixed(0)} prepared. Verify payment via Razorpay/Cashfree webhook to credit Customer-Funded Wallet.`,
  });
}
