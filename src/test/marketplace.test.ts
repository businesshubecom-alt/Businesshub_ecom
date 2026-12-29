import { beforeEach, describe, expect, it, vi } from "vitest";
import { commissionConfigSchema } from "@/validations/schemas";
import { orderService } from "@/services/order.service";
import { walletService } from "@/services/wallet.service";
import { withdrawalService } from "@/services/withdrawal.service";
import { mockAddresses, mockCartItems } from "@/services/mocks/db";
import { setMockCurrentUserByRole } from "@/services/mocks/store";

describe("Bzness Hub marketplace rules", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_API_MODE", "mock");
    window.sessionStorage.clear();
  });

  it("enforces 3-level commission sum equal to 20% (10% + 5% + 5%)", () => {
    expect(
      commissionConfigSchema.safeParse({
        level1Percent: 10,
        level2Percent: 5,
        level3Percent: 5,
        lockDays: 7,
      }).success,
    ).toBe(true);

    expect(
      commissionConfigSchema.safeParse({
        level1Percent: 12,
        level2Percent: 5,
        level3Percent: 5,
        lockDays: 7,
      }).success,
    ).toBe(false);
  });

  it("splits multi-vendor cart items into separate vendor sub-orders on checkout", async () => {
    setMockCurrentUserByRole("customer");
    const order = await orderService.createOrder({
      address: mockAddresses[0]!,
      items: mockCartItems,
      applyReferralCredit: true,
      applyWalletPaise: 0,
      paymentGateway: "razorpay",
    });
    expect(order.subOrders).toHaveLength(2);
    expect(order.referralCreditAppliedPaise).toBe(5000);
    expect(order.paymentStatus).toBe("mock_pending");
  });

  it("keeps wallet buckets segregated and blocks withdrawal exceeding selected bucket", async () => {
    setMockCurrentUserByRole("customer");
    const wallet = await walletService.getMyWallet();
    expect(wallet.balances.referralRewardCreditPaise).toBe(10000);
    expect(wallet.balances.withdrawableCommissionPaise).toBe(14990);

    await expect(
      withdrawalService.requestWithdrawal({
        sourceBucket: "withdrawableCommission",
        amountPaise: 999999,
        bankDetails: {
          accountHolderName: "Aarav Mehta",
          accountNumberMasked: "XXXX 7712",
          ifscCode: "ICIC0000552",
          bankName: "ICICI Bank",
        },
      }),
    ).rejects.toThrow(/exceeds available balance/i);
  });
});
