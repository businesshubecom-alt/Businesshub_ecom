import { describe, expect, it } from "vitest";
import {
  addDemoOrderEvent,
  addDemoReferral,
  createInitialDemoReferralState,
  DEMO_REFERRAL_ELIGIBILITY_EVENT,
  DEMO_REFERRAL_REWARD_PAISE,
  DEMO_REFERRAL_STORAGE_KEY,
  findDemoReferralCustomer,
  getDemoReferralNetwork,
  getDemoReferralStats,
  getDemoReferralStatus,
  isEligibleDemoOrder,
  loadDemoReferralState,
  setDemoReferralActivation,
  setDemoSpecialProduct,
  updateDemoOrderEvent,
} from "@/lib/demo-referrals";

function ids() {
  let value = 0;
  return () => `00000000-0000-4000-8000-${String(++value).padStart(12, "0")}`;
}

function addReferral(
  state: ReturnType<typeof createInitialDemoReferralState>,
  name: string,
  sponsorCode: string,
  idFactory: () => string = ids(),
) {
  return addDemoReferral(
    state,
    { displayName: name, sponsorCode, reason: "Local demo setup" },
    "admin",
    idFactory,
    "2026-12-11T00:00:00.000Z",
  );
}

describe("DEMO referral previews", () => {
  it("creates unique codes and supports an unlimited-depth sponsor tree", () => {
    const makeId = ids();
    const initial = createInitialDemoReferralState(makeId, "2026-12-01T00:00:00.000Z");
    const childState = addReferral(
      initial,
      "Referral One",
      initial.customers[0]!.referralCode,
      makeId,
    );
    const child = childState.customers[1]!;
    const grandchildState = addReferral(childState, "Referral Two", child.referralCode, makeId);
    const network = getDemoReferralNetwork(grandchildState, initial.customers[0]!.id);

    expect(new Set(grandchildState.customers.map((customer) => customer.referralCode)).size).toBe(
      3,
    );
    expect(network.map(({ level }) => level)).toEqual([1, 2]);
    expect(grandchildState.customers[2]!.sponsorId).toBe(child.id);
  });

  it("rejects invalid codes and non-admin relationship changes", () => {
    const initial = createInitialDemoReferralState(ids());
    expect(findDemoReferralCustomer(initial, initial.customers[0]!.referralCode)?.id).toBe(
      "demo-customer",
    );
    expect(findDemoReferralCustomer(initial, "invalid")).toBeUndefined();
    expect(() =>
      addDemoReferral(
        initial,
        { displayName: "Referral One", sponsorCode: "invalid", reason: "Demo" },
        "admin",
        ids(),
      ),
    ).toThrow("That DEMO referral code is not valid.");
    expect(() =>
      addDemoReferral(
        initial,
        {
          displayName: "Referral One",
          sponsorCode: initial.customers[0]!.referralCode,
          reason: "Demo",
        },
        "customer",
        ids(),
      ),
    ).toThrow("Only the DEMO Super Admin");
  });

  it("keeps the approved event disabled until admin activation", () => {
    const initial = createInitialDemoReferralState(ids());
    const withReferral = addReferral(initial, "Referral One", initial.customers[0]!.referralCode);
    const customer = withReferral.customers[1]!;
    const beforeActivation = addDemoOrderEvent(
      withReferral,
      {
        referredCustomerId: customer.id,
        paymentMethod: "online",
        status: "paid",
        paymentConfirmed: true,
        reason: "Demo event",
      },
      "admin",
      ids(),
    );

    expect(beforeActivation.config.eligibilityEvent).toBe(DEMO_REFERRAL_ELIGIBILITY_EVENT);
    expect(beforeActivation.config.active).toBe(false);
    expect(beforeActivation.ledger).toHaveLength(0);

    const activated = setDemoReferralActivation(
      beforeActivation,
      true,
      "Reviewed for demo",
      "admin",
      ids(),
    );
    expect(activated.config.active).toBe(true);
    expect(activated.ledger.filter((entry) => entry.type === "credit")).toHaveLength(1);
    expect(activated.ledger[0]?.amountPaise).toBe(DEMO_REFERRAL_REWARD_PAISE);
  });

  it("requires delivery and confirmed payment for COD and rejects failed, pending, cancelled, and refunded orders", () => {
    const rejectedStatuses = ["pending", "failed", "cancelled", "refunded"] as const;
    for (const status of rejectedStatuses) {
      expect(
        isEligibleDemoOrder({
          id: status,
          referredCustomerId: "customer",
          paymentMethod: "online",
          status,
          paymentConfirmed: true,
          createdAt: "",
          updatedAt: "",
        }),
      ).toBe(false);
    }

    const cod = {
      id: "cod-event",
      referredCustomerId: "customer",
      paymentMethod: "cod" as const,
      status: "delivered" as const,
      paymentConfirmed: false,
      createdAt: "",
      updatedAt: "",
    };
    expect(isEligibleDemoOrder(cod)).toBe(false);
    expect(isEligibleDemoOrder({ ...cod, paymentConfirmed: true })).toBe(true);
    expect(isEligibleDemoOrder({ ...cod, status: "paid", paymentConfirmed: true })).toBe(false);
  });

  it("issues only one reward per referred customer and reverses it after refund", () => {
    const makeId = ids();
    const initial = createInitialDemoReferralState(makeId);
    const withReferral = addReferral(
      initial,
      "Referral One",
      initial.customers[0]!.referralCode,
      makeId,
    );
    const referredId = withReferral.customers[1]!.id;
    const active = setDemoReferralActivation(
      withReferral,
      true,
      "Approved demo rule",
      "admin",
      makeId,
    );
    const credited = addDemoOrderEvent(
      active,
      {
        referredCustomerId: referredId,
        paymentMethod: "online",
        status: "paid",
        paymentConfirmed: true,
        reason: "Demo purchase",
      },
      "admin",
      makeId,
    );
    const event = credited.orderEvents[0]!;
    const duplicate = addDemoOrderEvent(
      credited,
      {
        referredCustomerId: referredId,
        paymentMethod: "online",
        status: "delivered",
        paymentConfirmed: true,
        reason: "Second demo purchase",
      },
      "admin",
      makeId,
    );
    expect(duplicate.ledger.filter((entry) => entry.type === "credit")).toHaveLength(1);

    const refunded = updateDemoOrderEvent(
      duplicate,
      event.id,
      { status: "refunded", paymentConfirmed: true, reason: "Demo refund" },
      "admin",
      makeId,
    );
    expect(refunded.ledger.filter((entry) => entry.type === "credit")).toHaveLength(1);
    expect(refunded.ledger.filter((entry) => entry.type === "reversal")).toHaveLength(1);
    expect(getDemoReferralStatus(refunded, referredId)).toBe("reversed");
    expect(getDemoReferralStats(refunded, initial.customers[0]!.id).availablePaise).toBe(0);
  });

  it("keeps the original sponsor unchanged while demo order events change", () => {
    const initial = createInitialDemoReferralState(ids());
    const withReferral = addReferral(initial, "Referral One", initial.customers[0]!.referralCode);
    const child = withReferral.customers[1]!;
    const active = setDemoReferralActivation(
      withReferral,
      true,
      "Approved demo rule",
      "admin",
      ids(),
    );
    const withOrder = addDemoOrderEvent(
      active,
      {
        referredCustomerId: child.id,
        paymentMethod: "online",
        status: "pending",
        paymentConfirmed: false,
        reason: "Demo order",
      },
      "admin",
      ids(),
    );
    const updated = updateDemoOrderEvent(
      withOrder,
      withOrder.orderEvents[0]!.id,
      { status: "paid", paymentConfirmed: true, reason: "Payment verified in demo" },
      "admin",
      ids(),
    );

    expect(updated.customers.find((customer) => customer.id === child.id)?.sponsorId).toBe(
      initial.customers[0]!.id,
    );
    expect(updated.ledger.filter((entry) => entry.type === "credit")).toHaveLength(1);
    expect(getDemoReferralStats(updated, initial.customers[0]!.id)).toMatchObject({
      earnedPaise: DEMO_REFERRAL_REWARD_PAISE,
      availablePaise: DEMO_REFERRAL_REWARD_PAISE,
      redeemedPaise: 0,
    });
  });

  it("rejects self-sponsor and cycle corruption in stored preview data", () => {
    const initial = createInitialDemoReferralState(ids());
    const withReferral = addReferral(initial, "Referral One", initial.customers[0]!.referralCode);
    const child = withReferral.customers[1]!;
    const cyclic = {
      ...withReferral,
      customers: withReferral.customers.map((customer) =>
        customer.id === child.id ? { ...customer, sponsorId: child.id } : customer,
      ),
    };
    try {
      localStorage.setItem(DEMO_REFERRAL_STORAGE_KEY, JSON.stringify(cyclic));
      expect(() => loadDemoReferralState()).toThrow("invalid sponsor");
      const sponsorCycle = {
        ...withReferral,
        customers: withReferral.customers.map((customer) =>
          customer.id === "demo-customer" ? { ...customer, sponsorId: child.id } : customer,
        ),
      };
      localStorage.setItem(DEMO_REFERRAL_STORAGE_KEY, JSON.stringify(sponsorCycle));
      expect(() => loadDemoReferralState()).toThrow("sponsor cycle");
    } finally {
      localStorage.removeItem(DEMO_REFERRAL_STORAGE_KEY);
    }
  });

  it("audits Special Product List changes and requires Super Admin", () => {
    const initial = createInitialDemoReferralState(ids());
    const updated = setDemoSpecialProduct(
      initial,
      "demo-product",
      true,
      "Demo list test",
      "admin",
      ids(),
    );
    expect(updated.specialProductIds).toEqual(["demo-product"]);
    expect(updated.audit.at(-1)?.action).toBe("demo_special_product_added");
    expect(() =>
      setDemoSpecialProduct(updated, "demo-product", false, "Demo list test", "customer", ids()),
    ).toThrow("Only the DEMO Super Admin");
  });
});
