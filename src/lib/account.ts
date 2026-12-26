"use client";

import { useQuery } from "@tanstack/react-query";
import { useMe } from "./auth";
import { getDemoSellerApplication } from "./demo-session";
import { getDemoOrders } from "./demo-orders";
import { getLocalMemberships, getLocalPayments, getLocalPlans } from "./local-store";
import type {
  MembershipPlan,
  Order,
  OrderItem,
  Payment,
  SellerEnquiry,
  SellerEnquiryEvent,
  SellerMembership,
} from "./types";

export const ORDER_STEPS = ["placed", "processing", "shipped", "delivered"] as const;

export type Enquiry = SellerEnquiry;
export type Plan = MembershipPlan;
export type { Payment, Order, OrderItem };
export type OrderWithItems = Order & { items: OrderItem[] };

/** The person's most recent seller application, or null. */
export function useEnquiry() {
  const { data: me } = useMe();
  return useQuery<SellerEnquiry | null>({
    queryKey: ["enquiry", me?.id],
    enabled: !!me,
    queryFn: async () => getDemoSellerApplication(me?.id),
  });
}

export function useEnquiryEvents(enquiryId: string | undefined) {
  return useQuery<SellerEnquiryEvent[]>({
    queryKey: ["enquiry-events", enquiryId],
    enabled: !!enquiryId,
    queryFn: async () => [
      {
        id: "ev1",
        enquiry_id: enquiryId ?? "demo-enquiry",
        status: "pending",
        note: "Application submitted",
        actor_id: "demo-seller",
        created_at: "2026-12-01T09:00:00Z",
      },
      {
        id: "ev2",
        enquiry_id: enquiryId ?? "demo-enquiry",
        status: "under_review",
        note: "Application is under review",
        actor_id: "demo-admin",
        created_at: "2026-12-01T14:00:00Z",
      },
      {
        id: "ev3",
        enquiry_id: enquiryId ?? "demo-enquiry",
        status: "approved",
        note: "Seller application approved",
        actor_id: "demo-admin",
        created_at: "2026-12-02T10:00:00Z",
      },
    ],
  });
}

/** The person's memberships, newest first. The first active one that has not ended is current. */
export function useMemberships() {
  const { data: me } = useMe();
  return useQuery<SellerMembership[]>({
    queryKey: ["memberships", me?.id],
    enabled: !!me,
    queryFn: async () => getLocalMemberships(me?.id),
  });
}

export const currentMembership = (rows: SellerMembership[] | undefined) =>
  rows?.find((m) => m.status === "active" && new Date(m.expires_at) > new Date()) ?? null;

export function usePlans() {
  return useQuery<MembershipPlan[]>({
    queryKey: ["plans", "active"],
    queryFn: async () => getLocalPlans().filter((p) => p.is_active),
  });
}

export function useMyPayments() {
  const { data: me } = useMe();
  return useQuery<Payment[]>({
    queryKey: ["payments", "mine", me?.id],
    enabled: !!me,
    queryFn: async () => (me ? getLocalPayments(me.id) : []),
  });
}

export function useMyOrders(limit = 100) {
  const { data: me } = useMe();
  return useQuery<OrderWithItems[]>({
    queryKey: ["orders", "mine", me?.id, limit],
    enabled: !!me,
    queryFn: async () => (getDemoOrders() as unknown as OrderWithItems[]).slice(0, limit),
  });
}
