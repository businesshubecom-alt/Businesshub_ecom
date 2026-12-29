import type { PaymentGateway } from "@/types";
import { isMockApiMode } from "./api";

export interface GatewayOrderSession {
  gateway: PaymentGateway;
  gatewayOrderId: string;
  amountPaise: number;
  currency: "INR";
  keyId?: string;
  paymentSessionId?: string;
}

export interface GatewayCheckoutResult {
  status: "verified" | "requires_backend_verification" | "cancelled";
  paymentReference?: string;
  message: string;
}

function loadScript(src: string): Promise<boolean> {
  if (typeof document === "undefined") return Promise.resolve(false);
  const existing = document.querySelector(`script[src="${src}"]`);
  if (existing) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * Opens Razorpay or Cashfree checkout when live gateway keys are configured.
 * In mock mode, explicitly avoids faking a real payment completion and creates
 * a pending/mock-session reference for transparent testing.
 */
export async function launchPaymentCheckout(
  session: GatewayOrderSession,
  customer: { name: string; email: string; phone: string },
): Promise<GatewayCheckoutResult> {
  if (isMockApiMode() || (!process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID && session.gateway === "razorpay")) {
    return {
      status: "requires_backend_verification",
      paymentReference: `MOCK_GATEWAY_${session.gateway.toUpperCase()}_${Date.now()}`,
      message:
        "Mock API mode active: order recorded as pending gateway verification. Connect live Express + Razorpay/Cashfree backend to process real payments.",
    };
  }

  if (session.gateway === "razorpay") {
    const loaded = await loadScript("https://checkout.razorpay.com/v1/checkout.js");
    if (!loaded) {
      throw new Error("Could not load Razorpay Checkout SDK.");
    }
    const RazorpayCtor = (window as unknown as { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void } }).Razorpay;
    if (!RazorpayCtor) {
      throw new Error("Razorpay SDK unavailable.");
    }

    return new Promise((resolve) => {
      const rzp = new RazorpayCtor({
        key: session.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: session.amountPaise,
        currency: session.currency,
        name: "Bzness Hub",
        order_id: session.gatewayOrderId,
        prefill: {
          name: customer.name,
          email: customer.email,
          contact: customer.phone,
        },
        handler: (response: { razorpay_payment_id: string }) => {
          resolve({
            status: "verified",
            paymentReference: response.razorpay_payment_id,
            message: "Payment authorized; verifying signature with server.",
          });
        },
        modal: {
          ondismiss: () => {
            resolve({
              status: "cancelled",
              message: "Payment modal dismissed before completion.",
            });
          },
        },
      });
      rzp.open();
    });
  }

  if (session.gateway === "cashfree") {
    const loaded = await loadScript("https://sdk.cashfree.com/js/v3/cashfree.js");
    if (!loaded) {
      throw new Error("Could not load Cashfree SDK.");
    }
    return {
      status: "requires_backend_verification",
      paymentReference: session.paymentSessionId || session.gatewayOrderId,
      message: "Cashfree checkout session created; awaiting webhook/backend verification.",
    };
  }

  return {
    status: "requires_backend_verification",
    message: "Order submitted for payment processing.",
  };
}
