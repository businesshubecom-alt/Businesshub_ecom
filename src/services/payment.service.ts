import { apiPost, isMockApiMode } from "@/lib/api";
import type { GatewayOrderSession } from "@/lib/payment-gateway";
import type { ApiResponse, PaymentGateway } from "@/types";

export const paymentService = {
  async createCheckoutSession(input: {
    orderId: string;
    gateway: PaymentGateway;
    amountPaise: number;
  }): Promise<GatewayOrderSession> {
    if (isMockApiMode()) {
      return {
        gateway: input.gateway,
        gatewayOrderId: `mock_gw_${input.orderId}`,
        amountPaise: input.amountPaise,
        currency: "INR",
      };
    }
    const res = await apiPost<ApiResponse<GatewayOrderSession>>("/payments/create-session", input);
    return res.data;
  },

  async verifyPayment(input: { orderId: string; paymentReference: string; gateway: PaymentGateway }) {
    if (isMockApiMode()) {
      return { verified: false, status: "mock_pending" as const };
    }
    const res = await apiPost<ApiResponse<{ verified: boolean; status: string }>>("/payments/verify", input);
    return res.data;
  },
};
