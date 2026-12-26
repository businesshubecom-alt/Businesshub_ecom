import { z } from "zod";
import type { DemoRole } from "@/lib/demo-session";

export const DEMO_REFERRAL_STORAGE_KEY = "bznesshub_demo_referrals_v1";
export const DEMO_REFERRAL_REWARD_PAISE = 5_000;
export const DEMO_REFERRAL_ELIGIBILITY_EVENT = "first_successfully_paid_order";

const orderStatusSchema = z.enum([
  "pending",
  "paid",
  "delivered",
  "failed",
  "cancelled",
  "refunded",
]);
const paymentMethodSchema = z.enum(["online", "cod"]);
const customerSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().min(1),
  referralCode: z.string().min(1),
  sponsorId: z.string().nullable(),
  joinedAt: z.string(),
});
const orderEventSchema = z.object({
  id: z.string().min(1),
  referredCustomerId: z.string().min(1),
  paymentMethod: paymentMethodSchema,
  status: orderStatusSchema,
  paymentConfirmed: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
const ledgerEntrySchema = z.object({
  id: z.string().min(1),
  sponsorId: z.string().min(1),
  referredCustomerId: z.string().min(1),
  orderEventId: z.string().min(1),
  type: z.enum(["credit", "reversal", "redemption"]),
  amountPaise: z.number().int(),
  createdAt: z.string(),
});
const auditEntrySchema = z.object({
  id: z.string().min(1),
  actorId: z.string().min(1),
  action: z.string().min(1),
  reason: z.string().min(1),
  details: z.string().min(1),
  createdAt: z.string(),
});

export const demoReferralStateSchema = z.object({
  version: z.literal(1),
  config: z.object({
    rewardAmountPaise: z.literal(DEMO_REFERRAL_REWARD_PAISE),
    eligibilityEvent: z.literal(DEMO_REFERRAL_ELIGIBILITY_EVENT),
    active: z.boolean(),
    activatedAt: z.string().nullable(),
  }),
  customers: z.array(customerSchema),
  orderEvents: z.array(orderEventSchema),
  ledger: z.array(ledgerEntrySchema),
  specialProductIds: z.array(z.string()),
  audit: z.array(auditEntrySchema),
});

export type DemoReferralState = z.infer<typeof demoReferralStateSchema>;
export type DemoReferralCustomer = DemoReferralState["customers"][number];
export type DemoReferralOrderEvent = DemoReferralState["orderEvents"][number];
export type DemoReferralLedgerEntry = DemoReferralState["ledger"][number];
export type DemoOrderStatus = z.infer<typeof orderStatusSchema>;
export type DemoPaymentMethod = z.infer<typeof paymentMethodSchema>;
export type DemoReferralStatus = "pending" | "eligible" | "reversed";

type IdFactory = () => string;

const createId: IdFactory = () => {
  if (!globalThis.crypto?.randomUUID)
    throw new Error("Secure random IDs are unavailable in this browser.");
  return globalThis.crypto.randomUUID();
};

function assertAdmin(role: DemoRole) {
  if (role !== "admin")
    throw new Error("Only the DEMO Super Admin can manage referral preview data.");
}

function uniqueCode(usedCodes: Iterable<string>, idFactory: IdFactory): string {
  const used = new Set([...usedCodes].map((code) => code.toUpperCase()));
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = `BZ${idFactory().replace(/-/g, "").slice(-8).toUpperCase()}`;
    if (!used.has(code)) return code;
  }
  throw new Error("Could not generate a unique demo referral code. Please try again.");
}

function assertValidState(value: unknown): DemoReferralState {
  const parsed = demoReferralStateSchema.safeParse(value);
  if (!parsed.success)
    throw new Error("DEMO referral data is invalid. Clear the local preview data and try again.");

  const customers = new Map(parsed.data.customers.map((customer) => [customer.id, customer]));
  if (!customers.has("demo-customer")) {
    throw new Error("DEMO referral data is missing the preview customer.");
  }
  const ids = new Set<string>();
  const codes = new Set<string>();
  for (const customer of parsed.data.customers) {
    if (ids.has(customer.id) || codes.has(customer.referralCode.toUpperCase())) {
      throw new Error("DEMO referral data contains duplicate customers or codes.");
    }
    ids.add(customer.id);
    codes.add(customer.referralCode.toUpperCase());
    if (
      customer.sponsorId &&
      (!customers.has(customer.sponsorId) || customer.sponsorId === customer.id)
    ) {
      throw new Error("DEMO referral data references an invalid sponsor.");
    }
    let sponsorId = customer.sponsorId;
    const ancestors = new Set([customer.id]);
    while (sponsorId) {
      if (ancestors.has(sponsorId)) throw new Error("DEMO referral data contains a sponsor cycle.");
      ancestors.add(sponsorId);
      sponsorId = customers.get(sponsorId)?.sponsorId ?? null;
    }
  }
  const orderEvents = new Map<string, DemoReferralOrderEvent>();
  for (const event of parsed.data.orderEvents) {
    if (orderEvents.has(event.id) || !customers.get(event.referredCustomerId)?.sponsorId) {
      throw new Error("DEMO referral data contains a duplicate or invalid order event.");
    }
    orderEvents.set(event.id, event);
  }
  const creditsByReferral = new Map<string, DemoReferralLedgerEntry>();
  const reversals = new Set<string>();
  const ledgerIds = new Set<string>();
  const balances = new Map<string, number>();
  for (const entry of parsed.data.ledger) {
    if (ledgerIds.has(entry.id))
      throw new Error("DEMO referral data contains duplicate ledger entries.");
    ledgerIds.add(entry.id);
    if (entry.type === "redemption") {
      throw new Error("DEMO referral credit cannot be redeemed or used at checkout.");
    }
    const referred = customers.get(entry.referredCustomerId);
    const event = orderEvents.get(entry.orderEventId);
    if (
      !referred ||
      referred.sponsorId !== entry.sponsorId ||
      event?.referredCustomerId !== entry.referredCustomerId
    ) {
      throw new Error("DEMO referral ledger entry has an invalid sponsor or source event.");
    }
    if (entry.type === "credit") {
      if (
        entry.amountPaise !== DEMO_REFERRAL_REWARD_PAISE ||
        creditsByReferral.has(entry.referredCustomerId)
      ) {
        throw new Error("DEMO referral data contains an invalid or duplicate reward.");
      }
      creditsByReferral.set(entry.referredCustomerId, entry);
    } else {
      const credit = creditsByReferral.get(entry.referredCustomerId);
      if (
        entry.amountPaise !== -DEMO_REFERRAL_REWARD_PAISE ||
        !credit ||
        credit.orderEventId !== entry.orderEventId ||
        reversals.has(entry.orderEventId)
      ) {
        throw new Error("DEMO referral data contains an invalid or duplicate reversal.");
      }
      reversals.add(entry.orderEventId);
    }
    balances.set(entry.sponsorId, (balances.get(entry.sponsorId) ?? 0) + entry.amountPaise);
  }
  if ([...balances.values()].some((balance) => balance < 0)) {
    throw new Error("DEMO referral data cannot contain a negative credit balance.");
  }
  return parsed.data;
}

export function createInitialDemoReferralState(
  idFactory: IdFactory = createId,
  now = new Date().toISOString(),
): DemoReferralState {
  return {
    version: 1,
    config: {
      rewardAmountPaise: DEMO_REFERRAL_REWARD_PAISE,
      eligibilityEvent: DEMO_REFERRAL_ELIGIBILITY_EVENT,
      active: false,
      activatedAt: null,
    },
    customers: [
      {
        id: "demo-customer",
        displayName: "Demo Customer",
        referralCode: uniqueCode([], idFactory),
        sponsorId: null,
        joinedAt: now,
      },
    ],
    orderEvents: [],
    ledger: [],
    specialProductIds: [],
    audit: [],
  };
}

export function loadDemoReferralState(): DemoReferralState {
  if (typeof window === "undefined")
    throw new Error("DEMO referral preview is only available in a browser.");
  const raw = window.localStorage.getItem(DEMO_REFERRAL_STORAGE_KEY);
  if (!raw) {
    const initial = createInitialDemoReferralState();
    saveDemoReferralState(initial);
    return initial;
  }
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error(
      "DEMO referral data could not be read. Clear the local preview data and try again.",
    );
  }
  return assertValidState(value);
}

export function saveDemoReferralState(state: DemoReferralState): void {
  if (typeof window === "undefined")
    throw new Error("DEMO referral preview is only available in a browser.");
  window.localStorage.setItem(DEMO_REFERRAL_STORAGE_KEY, JSON.stringify(assertValidState(state)));
}

export function findDemoReferralCustomer(
  state: DemoReferralState,
  referralCode: string,
): DemoReferralCustomer | undefined {
  const normalized = referralCode.trim().toUpperCase();
  return state.customers.find((customer) => customer.referralCode.toUpperCase() === normalized);
}

function audit(
  state: DemoReferralState,
  idFactory: IdFactory,
  now: string,
  actorId: string,
  action: string,
  reason: string,
  details: string,
): DemoReferralState["audit"] {
  return [...state.audit, { id: idFactory(), actorId, action, reason, details, createdAt: now }];
}

export function addDemoReferral(
  state: DemoReferralState,
  input: { displayName: string; sponsorCode: string; reason: string },
  role: DemoRole,
  idFactory: IdFactory = createId,
  now = new Date().toISOString(),
): DemoReferralState {
  assertAdmin(role);
  const displayName = input.displayName.trim();
  if (displayName.length < 2 || displayName.length > 60)
    throw new Error("Enter a display name between 2 and 60 characters.");
  if (input.reason.trim().length < 3)
    throw new Error("Provide a reason for adding this DEMO referral.");
  const sponsor = findDemoReferralCustomer(state, input.sponsorCode);
  if (!sponsor) throw new Error("That DEMO referral code is not valid.");
  const id = idFactory();
  if (state.customers.some((customer) => customer.id === id))
    throw new Error("Could not create a unique demo customer.");
  const customer: DemoReferralCustomer = {
    id,
    displayName,
    referralCode: uniqueCode(
      state.customers.map((item) => item.referralCode),
      idFactory,
    ),
    sponsorId: sponsor.id,
    joinedAt: now,
  };
  const next = {
    ...state,
    customers: [...state.customers, customer],
    audit: audit(
      state,
      idFactory,
      now,
      "demo-admin",
      "demo_referral_added",
      input.reason.trim(),
      `${displayName} joined through ${sponsor.referralCode}.`,
    ),
  };
  return assertValidState(next);
}

export function addDemoOrderEvent(
  state: DemoReferralState,
  input: {
    referredCustomerId: string;
    paymentMethod: DemoPaymentMethod;
    status: DemoOrderStatus;
    paymentConfirmed: boolean;
    reason: string;
  },
  role: DemoRole,
  idFactory: IdFactory = createId,
  now = new Date().toISOString(),
): DemoReferralState {
  assertAdmin(role);
  if (input.reason.trim().length < 3)
    throw new Error("Provide a reason for recording this DEMO order event.");
  const customer = state.customers.find((item) => item.id === input.referredCustomerId);
  if (!customer?.sponsorId)
    throw new Error("Choose a referred DEMO customer with an original sponsor.");
  const event: DemoReferralOrderEvent = {
    id: idFactory(),
    referredCustomerId: customer.id,
    paymentMethod: input.paymentMethod,
    status: input.status,
    paymentConfirmed: input.paymentConfirmed,
    createdAt: now,
    updatedAt: now,
  };
  const next: DemoReferralState = {
    ...state,
    orderEvents: [...state.orderEvents, event],
    audit: audit(
      state,
      idFactory,
      now,
      "demo-admin",
      "demo_order_event_added",
      input.reason.trim(),
      `Recorded ${input.paymentMethod} ${input.status} event for ${customer.displayName}.`,
    ),
  };
  return reconcileDemoReferralRewards(next, role, idFactory, now);
}

export function updateDemoOrderEvent(
  state: DemoReferralState,
  eventId: string,
  input: { status: DemoOrderStatus; paymentConfirmed: boolean; reason: string },
  role: DemoRole,
  idFactory: IdFactory = createId,
  now = new Date().toISOString(),
): DemoReferralState {
  assertAdmin(role);
  if (input.reason.trim().length < 3)
    throw new Error("Provide a reason for changing this DEMO order event.");
  const existing = state.orderEvents.find((event) => event.id === eventId);
  if (!existing) throw new Error("The DEMO order event no longer exists.");
  const next: DemoReferralState = {
    ...state,
    orderEvents: state.orderEvents.map((event) =>
      event.id === eventId
        ? {
            ...event,
            status: input.status,
            paymentConfirmed: input.paymentConfirmed,
            updatedAt: now,
          }
        : event,
    ),
    audit: audit(
      state,
      idFactory,
      now,
      "demo-admin",
      "demo_order_event_updated",
      input.reason.trim(),
      `Updated ${existing.id} to ${input.status}; payment confirmed: ${input.paymentConfirmed}.`,
    ),
  };
  return reconcileDemoReferralRewards(next, role, idFactory, now);
}

export function isEligibleDemoOrder(event: DemoReferralOrderEvent): boolean {
  if (
    !event.paymentConfirmed ||
    event.status === "pending" ||
    event.status === "failed" ||
    event.status === "cancelled" ||
    event.status === "refunded"
  ) {
    return false;
  }
  if (event.paymentMethod === "cod") return event.status === "delivered";
  return event.status === "paid" || event.status === "delivered";
}

export function reconcileDemoReferralRewards(
  state: DemoReferralState,
  role: DemoRole,
  idFactory: IdFactory = createId,
  now = new Date().toISOString(),
): DemoReferralState {
  assertAdmin(role);
  const ledger = [...state.ledger];
  const auditEntries = [...state.audit];

  for (const credit of ledger.filter((entry) => entry.type === "credit")) {
    const sourceEvent = state.orderEvents.find((event) => event.id === credit.orderEventId);
    const reversed = ledger.some(
      (entry) => entry.type === "reversal" && entry.orderEventId === credit.orderEventId,
    );
    if (sourceEvent && !isEligibleDemoOrder(sourceEvent) && !reversed) {
      ledger.push({
        id: idFactory(),
        sponsorId: credit.sponsorId,
        referredCustomerId: credit.referredCustomerId,
        orderEventId: credit.orderEventId,
        type: "reversal",
        amountPaise: -DEMO_REFERRAL_REWARD_PAISE,
        createdAt: now,
      });
      auditEntries.push({
        id: idFactory(),
        actorId: "demo-admin",
        action: "demo_reward_reversed",
        reason: "The DEMO qualifying order is no longer eligible.",
        details: `Reversed the credit for referred customer ${credit.referredCustomerId}.`,
        createdAt: now,
      });
    }
  }

  if (state.config.active) {
    for (const customer of state.customers) {
      if (
        !customer.sponsorId ||
        ledger.some((entry) => entry.type === "credit" && entry.referredCustomerId === customer.id)
      )
        continue;
      const event = state.orderEvents
        .filter(
          (candidate) =>
            candidate.referredCustomerId === customer.id && isEligibleDemoOrder(candidate),
        )
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
      if (!event) continue;
      ledger.push({
        id: idFactory(),
        sponsorId: customer.sponsorId,
        referredCustomerId: customer.id,
        orderEventId: event.id,
        type: "credit",
        amountPaise: DEMO_REFERRAL_REWARD_PAISE,
        createdAt: now,
      });
      auditEntries.push({
        id: idFactory(),
        actorId: "demo-admin",
        action: "demo_reward_credited",
        reason: "The active DEMO eligibility rule was met.",
        details: `Credited ₹50 to the original sponsor of ${customer.displayName}.`,
        createdAt: now,
      });
    }
  }

  return assertValidState({ ...state, ledger, audit: auditEntries });
}

export function setDemoReferralActivation(
  state: DemoReferralState,
  active: boolean,
  reason: string,
  role: DemoRole,
  idFactory: IdFactory = createId,
  now = new Date().toISOString(),
): DemoReferralState {
  assertAdmin(role);
  if (reason.trim().length < 3)
    throw new Error("Provide a reason to activate or deactivate demo referral rewards.");
  const next: DemoReferralState = {
    ...state,
    config: { ...state.config, active, activatedAt: active ? now : null },
    audit: audit(
      state,
      idFactory,
      now,
      "demo-admin",
      active ? "demo_referral_rewards_activated" : "demo_referral_rewards_deactivated",
      reason.trim(),
      `Reward rule: ₹50 for ${state.config.eligibilityEvent}; status: ${active ? "active" : "inactive"}.`,
    ),
  };
  return reconcileDemoReferralRewards(next, role, idFactory, now);
}

export function setDemoSpecialProduct(
  state: DemoReferralState,
  productId: string,
  eligible: boolean,
  reason: string,
  role: DemoRole,
  idFactory: IdFactory = createId,
  now = new Date().toISOString(),
): DemoReferralState {
  assertAdmin(role);
  if (!productId.trim()) throw new Error("Choose a DEMO product.");
  if (reason.trim().length < 3)
    throw new Error("Provide a reason for changing the DEMO Special Product List.");
  const specialProductIds = eligible
    ? [...new Set([...state.specialProductIds, productId])]
    : state.specialProductIds.filter((id) => id !== productId);
  return assertValidState({
    ...state,
    specialProductIds,
    audit: audit(
      state,
      idFactory,
      now,
      "demo-admin",
      eligible ? "demo_special_product_added" : "demo_special_product_removed",
      reason.trim(),
      `${productId} ${eligible ? "added to" : "removed from"} the DEMO Special Product List.`,
    ),
  });
}

export function getDemoReferralNetwork(
  state: DemoReferralState,
  rootId: string,
): Array<{ customer: DemoReferralCustomer; level: number }> {
  const children = new Map<string, DemoReferralCustomer[]>();
  for (const customer of state.customers) {
    if (!customer.sponsorId) continue;
    const group = children.get(customer.sponsorId) ?? [];
    group.push(customer);
    children.set(customer.sponsorId, group);
  }
  const result: Array<{ customer: DemoReferralCustomer; level: number }> = [];
  const visited = new Set([rootId]);
  const queue = (children.get(rootId) ?? []).map((customer) => ({ customer, level: 1 }));
  while (queue.length) {
    const current = queue.shift();
    if (!current || visited.has(current.customer.id)) continue;
    visited.add(current.customer.id);
    result.push(current);
    for (const child of children.get(current.customer.id) ?? [])
      queue.push({ customer: child, level: current.level + 1 });
  }
  return result;
}

export function getDemoReferralStatus(
  state: DemoReferralState,
  referredCustomerId: string,
): DemoReferralStatus {
  const credits = state.ledger.filter(
    (entry) => entry.referredCustomerId === referredCustomerId && entry.type === "credit",
  );
  if (!credits.length) return "pending";
  return credits.some((credit) =>
    state.ledger.some(
      (entry) => entry.type === "reversal" && entry.orderEventId === credit.orderEventId,
    ),
  )
    ? "reversed"
    : "eligible";
}

export function getDemoReferralStats(state: DemoReferralState, customerId: string) {
  const direct = state.customers.filter((customer) => customer.sponsorId === customerId);
  const network = getDemoReferralNetwork(state, customerId);
  const rewards = state.ledger.filter((entry) => entry.sponsorId === customerId);
  const earnedPaise = rewards
    .filter((entry) => entry.type === "credit")
    .reduce((sum, entry) => sum + entry.amountPaise, 0);
  const redeemedPaise = rewards
    .filter((entry) => entry.type === "redemption")
    .reduce((sum, entry) => sum + Math.abs(entry.amountPaise), 0);
  const availablePaise = rewards.reduce((sum, entry) => sum + entry.amountPaise, 0);
  const eligibleCount = direct.filter(
    (customer) => getDemoReferralStatus(state, customer.id) === "eligible",
  ).length;
  const pendingCount = direct.filter(
    (customer) => getDemoReferralStatus(state, customer.id) === "pending",
  ).length;
  return {
    peopleReferred: network.length,
    successfulReferrals: eligibleCount,
    pendingReferrals: pendingCount,
    earnedPaise,
    availablePaise,
    redeemedPaise,
  };
}
