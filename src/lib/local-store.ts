import { demoMembership } from "./demo-data";
import { addDemoNotification } from "./demo-session";
import type {
  Address,
  Category,
  MembershipPlan,
  Payment,
  ProductReview,
  SellerMembership,
  SellerProfile,
} from "./types";

export const LOCAL_CATEGORIES: Category[] = [
  { id: "demo-electronics", name: "Electronics", slug: "electronics" },
  { id: "demo-fashion", name: "Fashion", slug: "fashion" },
  { id: "demo-home", name: "Home & Kitchen", slug: "home-kitchen" },
  { id: "demo-sports", name: "Sports & Fitness", slug: "sports" },
];

const ADDRESSES_KEY = "bznesshub_local_addresses";
const PLANS_KEY = "bznesshub_local_plans";
const MEMBERSHIPS_KEY = "bznesshub_local_memberships";
const PAYMENTS_KEY = "bznesshub_local_payments";
const SELLERS_KEY = "bznesshub_local_sellers";
const REVIEWS_KEY = "bznesshub_local_reviews";
const DOCUMENTS_KEY = "bznesshub_local_documents";
const LOCAL_USERS_KEY = "bznesshub_local_users";
const ACTIVE_LOCAL_USER_KEY = "bznesshub_local_active_user";

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  }
}

export type LocalUserAccount = {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  password: string;
  created_at: string;
  updated_at: string;
};

export function getLocalUsers(): LocalUserAccount[] {
  return readJson<LocalUserAccount[]>(LOCAL_USERS_KEY, []);
}

export function registerLocalUser(input: {
  email: string;
  full_name: string;
  phone: string;
  password: string;
}): LocalUserAccount {
  const email = input.email.trim().toLowerCase();
  const users = getLocalUsers();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    throw new Error("An account with this email already exists. Please sign in.");
  }
  const now = new Date().toISOString();
  const user: LocalUserAccount = {
    id: `local-${crypto.randomUUID()}`,
    email,
    full_name: input.full_name.trim(),
    phone: input.phone.trim(),
    password: input.password,
    created_at: now,
    updated_at: now,
  };
  writeJson(LOCAL_USERS_KEY, [user, ...users]);
  return user;
}

export function signInLocalUser(email: string, password: string): LocalUserAccount | null {
  const normalized = email.trim().toLowerCase();
  const user = getLocalUsers().find((u) => u.email.toLowerCase() === normalized && u.password === password);
  if (!user) return null;
  writeJson(ACTIVE_LOCAL_USER_KEY, user.id);
  return user;
}

export function getActiveLocalUser(): LocalUserAccount | null {
  const id = readJson<string | null>(ACTIVE_LOCAL_USER_KEY, null);
  if (!id) return null;
  return getLocalUsers().find((u) => u.id === id) ?? null;
}

export function clearActiveLocalUser() {
  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem(ACTIVE_LOCAL_USER_KEY);
  }
}

export function updateLocalUserPassword(newPassword: string): boolean {
  const active = getActiveLocalUser();
  if (!active) return false;
  const now = new Date().toISOString();
  const users = getLocalUsers().map((u) =>
    u.id === active.id ? { ...u, password: newPassword, updated_at: now } : u,
  );
  writeJson(LOCAL_USERS_KEY, users);
  return true;
}

const DEFAULT_ADDRESS: Address = {
  id: "00000000-0000-4000-8000-000000000003",
  user_id: "demo-customer",
  full_name: "Customer Demo",
  phone: "9999999999",
  line1: "Demo address",
  line2: "Near city center",
  city: "Hyderabad",
  state: "Telangana",
  pincode: "500001",
  is_default: true,
  created_at: "2026-12-11T10:00:00Z",
  updated_at: "2026-12-11T10:00:00Z",
};

export function getLocalAddresses(userId: string): Address[] {
  const saved = readJson<Address[] | null>(ADDRESSES_KEY, null);
  if (!saved) return [DEFAULT_ADDRESS];
  return saved.filter((a) => a.user_id === userId || a.user_id === "demo-customer");
}

export function addLocalAddress(
  userId: string,
  input: Pick<Address, "full_name" | "phone" | "line1" | "line2" | "city" | "state" | "pincode">,
): Address {
  const existing = readJson<Address[] | null>(ADDRESSES_KEY, null) ?? [DEFAULT_ADDRESS];
  const now = new Date().toISOString();
  const addr: Address = {
    id: crypto.randomUUID(),
    user_id: userId,
    ...input,
    is_default: existing.length === 0,
    created_at: now,
    updated_at: now,
  };
  writeJson(ADDRESSES_KEY, [addr, ...existing]);
  return addr;
}

const DEFAULT_PLANS: MembershipPlan[] = [
  {
    id: "demo-basic",
    name: "Basic",
    description: "For new sellers getting started.",
    price_paise: 99900,
    duration_days: 30,
    product_limit: 25,
    features: ["Up to 25 product listings", "Seller dashboard", "Order management"],
    is_active: true,
    sort_order: 1,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "demo-premium",
    name: "Premium",
    description: "For growing stores.",
    price_paise: 249900,
    duration_days: 90,
    product_limit: 200,
    features: ["Up to 200 product listings", "Sales analytics", "Priority review"],
    is_active: true,
    sort_order: 2,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "demo-enterprise",
    name: "Enterprise",
    description: "For established brands.",
    price_paise: 799900,
    duration_days: 365,
    product_limit: null,
    features: ["Unlimited listings", "Dedicated support"],
    is_active: true,
    sort_order: 3,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
];

export function getLocalPlans(): MembershipPlan[] {
  return readJson<MembershipPlan[] | null>(PLANS_KEY, null) ?? DEFAULT_PLANS;
}

export function addLocalPlan(
  input: Pick<MembershipPlan, "name" | "description" | "price_paise" | "duration_days" | "product_limit" | "features">,
): MembershipPlan {
  const plans = getLocalPlans();
  const now = new Date().toISOString();
  const plan: MembershipPlan = {
    id: `plan-${crypto.randomUUID()}`,
    ...input,
    is_active: true,
    sort_order: plans.length + 1,
    created_at: now,
    updated_at: now,
  };
  writeJson(PLANS_KEY, [...plans, plan]);
  return plan;
}

export function getLocalMemberships(userId?: string): SellerMembership[] {
  const list = readJson<SellerMembership[] | null>(MEMBERSHIPS_KEY, null) ?? [demoMembership];
  return userId ? list.filter((m) => m.user_id === userId || (userId === "demo-customer" && m.user_id === "demo-seller")) : list;
}

export function activateLocalMembership(userId: string, planId: string, note: string) {
  const plan = getLocalPlans().find((p) => p.id === planId);
  if (!plan) throw new Error("Selected plan not found");
  const now = new Date();
  const expires = new Date(now.getTime() + plan.duration_days * 24 * 60 * 60 * 1000);
  const paymentId = `pay-${crypto.randomUUID()}`;
  const payment: Payment = {
    id: paymentId,
    user_id: userId,
    purpose: "membership",
    amount_paise: plan.price_paise,
    method: "manual",
    status: "paid",
    receipt_number: `REC-${Date.now().toString().slice(-6)}`,
    provider_payment_id: paymentId,
    notes: note.trim(),
    paid_at: now.toISOString(),
    created_at: now.toISOString(),
  };
  const payments = readJson<Payment[]>(PAYMENTS_KEY, []);
  writeJson(PAYMENTS_KEY, [payment, ...payments]);

  const seller = getLocalSellers().find((s) => s.user_id === userId);
  const membership: SellerMembership = {
    id: `mem-${crypto.randomUUID()}`,
    seller_id: seller?.id ?? userId,
    user_id: userId,
    plan_id: plan.id,
    plan_name: plan.name,
    product_limit: plan.product_limit,
    starts_at: now.toISOString(),
    expires_at: expires.toISOString(),
    status: "active",
    payment_id: paymentId,
    reminder_sent_at: null,
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
  };
  const existing = getLocalMemberships();
  writeJson(MEMBERSHIPS_KEY, [membership, ...existing]);
  addDemoNotification({
    id: crypto.randomUUID(),
    user_id: userId,
    type: "membership_activated",
    title: "Membership activated",
    body: `Your ${plan.name} membership is now active.`,
    link: "/seller/membership",
    is_read: false,
    created_at: now.toISOString(),
  });
}

export function getLocalPayments(userId: string): Payment[] {
  return readJson<Payment[]>(PAYMENTS_KEY, []).filter((p) => p.user_id === userId);
}

const DEFAULT_SELLERS: SellerProfile[] = [
  {
    id: "demo-seller",
    user_id: "demo-seller",
    seller_code: "DEMO-SELLER",
    store_name: "Bzness Hub Demo Store",
    store_description: "Demo marketplace store",
    logo_url: null,
    contact_email: "seller.demo@bznesshub.com",
    contact_phone: "9999999999",
    address: "Demo address",
    status: "active",
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "demo-seller-2",
    user_id: "demo-seller-2",
    seller_code: "DEMO-2",
    store_name: "UrbanStyle India",
    store_description: "Contemporary fashion and accessories.",
    logo_url: null,
    contact_email: "neha@example.com",
    contact_phone: "9876543211",
    address: "Mumbai",
    status: "active",
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "demo-seller-3",
    user_id: "demo-seller-3",
    seller_code: "DEMO-3",
    store_name: "HomeCraft",
    store_description: "Thoughtful home and kitchen essentials.",
    logo_url: null,
    contact_email: "arjun@example.com",
    contact_phone: "9876543212",
    address: "Bengaluru",
    status: "suspended",
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
];

export function getLocalSellers(): SellerProfile[] {
  return readJson<SellerProfile[] | null>(SELLERS_KEY, null) ?? DEFAULT_SELLERS;
}

export function getLocalSellerById(sellerId: string): SellerProfile | null {
  return getLocalSellers().find((s) => s.id === sellerId) ?? null;
}

export function updateLocalSeller(
  sellerId: string,
  patch: Partial<Pick<SellerProfile, "store_name" | "store_description" | "contact_email" | "contact_phone" | "address" | "logo_url" | "status">>,
) {
  const now = new Date().toISOString();
  const next = getLocalSellers().map((s) => (s.id === sellerId ? { ...s, ...patch, updated_at: now } : s));
  writeJson(SELLERS_KEY, next);
}

export function getLocalProductReviews(productId: string): ProductReview[] {
  return readJson<ProductReview[]>(REVIEWS_KEY, []).filter((r) => r.product_id === productId);
}

export function upsertLocalProductReview(input: Omit<ProductReview, "id" | "created_at">) {
  const all = readJson<ProductReview[]>(REVIEWS_KEY, []);
  const now = new Date().toISOString();
  const existingIdx = all.findIndex((r) => r.product_id === input.product_id && r.user_id === input.user_id);
  if (existingIdx >= 0) {
    all[existingIdx] = { ...all[existingIdx]!, ...input, created_at: now };
  } else {
    all.unshift({ id: crypto.randomUUID(), ...input, created_at: now });
  }
  writeJson(REVIEWS_KEY, all);
}

export function saveLocalDocumentDataUrl(path: string, dataUrl: string) {
  const docs = readJson<Record<string, string>>(DOCUMENTS_KEY, {});
  docs[path] = dataUrl;
  writeJson(DOCUMENTS_KEY, docs);
}

export function getLocalDocumentDataUrl(path: string): string | null {
  const docs = readJson<Record<string, string>>(DOCUMENTS_KEY, {});
  return docs[path] ?? null;
}

export function broadcastLocalNotification(title: string, body: string, audience: string): number {
  const recipients = audience === "sellers" ? ["demo-seller"] : ["demo-customer", "demo-seller"];
  const now = new Date().toISOString();
  for (const userId of recipients) {
    addDemoNotification({
      id: crypto.randomUUID(),
      user_id: userId,
      type: "announcement",
      title,
      body,
      link: null,
      is_read: false,
      created_at: now,
    });
  }
  return recipients.length;
}
