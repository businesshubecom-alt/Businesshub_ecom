import type { QueryClient } from "@tanstack/react-query";

export type DemoRole = "customer" | "seller" | "admin";

export const DEMO_PASSWORD = "Bz!n3ss#Demo#2026!Qx7";

export function getDemoRole(): DemoRole | null {
  if (typeof window === "undefined") return null;
  const role = window.sessionStorage.getItem("bznesshub_demo_role");
  return role === "customer" || role === "seller" || role === "admin" ? role : null;
}

export function startDemoSession(role: DemoRole) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem("bznesshub_demo_role", role);
}

export async function switchDemoSession(queryClient: QueryClient, role: DemoRole) {
  await queryClient.cancelQueries();
  queryClient.clear();
  startDemoSession(role);
}

export function clearDemoSession() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem("bznesshub_demo_role");
}

export type DemoSellerApplicationStatus = "pending" | "under_review" | "info_requested" | "approved" | "rejected";

export type DemoSellerApplication = {
  id: string;
  user_id: string;
  can_resubmit: boolean;
  full_name: string;
  business_name: string;
  email: string;
  phone: string;
  business_address: string;
  product_category: string;
  description: string;
  document_paths: string[];
  status: DemoSellerApplicationStatus;
  rejection_reason: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
};

const DEMO_APPLICATION_KEY = "bznesshub_demo_seller_application";

export function getDemoSellerApplicationStatus(userId?: string): DemoSellerApplicationStatus | null {
  if (typeof window === "undefined") return null;
  const application = userId ? getDemoSellerApplication(userId) : null;
  if (userId && !application) return null;
  if (application) return application.status;
  const status = window.sessionStorage.getItem("bznesshub_demo_seller_status");
  return status === "pending" || status === "under_review" || status === "info_requested" || status === "approved" || status === "rejected"
    ? status
    : null;
}

export function getDemoSellerApplication(userId?: string): DemoSellerApplication | null {
  if (typeof window === "undefined") return null;
  try {
    const application = window.sessionStorage.getItem(DEMO_APPLICATION_KEY);
    if (!application) return null;
    const parsed = JSON.parse(application) as DemoSellerApplication;
    return userId && parsed.user_id !== userId ? null : parsed;
  } catch {
    return null;
  }
}

export function saveDemoSellerApplication(application: DemoSellerApplication) {
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(DEMO_APPLICATION_KEY, JSON.stringify(application));
  }
}

export function setDemoSellerApplicationStatus(status: DemoSellerApplicationStatus, note?: string | null) {
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem("bznesshub_demo_seller_status", status);
    const application = getDemoSellerApplication();
    if (application) {
      const now = new Date().toISOString();
      saveDemoSellerApplication({
        ...application,
        status,
        rejection_reason: status === "rejected" ? note ?? null : null,
        admin_note: status === "info_requested" ? note ?? null : null,
        updated_at: now,
        reviewed_at: status === "pending" ? null : now,
        reviewed_by: status === "pending" ? null : "demo-admin",
      });
    }
  }
}

export function getDemoSellerApproved() {
  return getDemoSellerApplicationStatus("demo-customer") === "approved";
}

export type DemoNotification = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
};

export function addDemoNotification(notification: DemoNotification) {
  if (typeof window === "undefined") return;
  const key = "bznesshub_demo_notifications";
  let notifications: DemoNotification[] = [];
  try {
    notifications = JSON.parse(window.sessionStorage.getItem(key) ?? "[]") as DemoNotification[];
  } catch {
    notifications = [];
  }
  window.sessionStorage.setItem(key, JSON.stringify([notification, ...notifications]));
}

export function markDemoNotificationRead(userId: string, notificationId: string) {
  const notifications = getDemoNotifications();
  const updated = notifications.map((notification) =>
    notification.user_id === userId && notification.id === notificationId
      ? { ...notification, is_read: true }
      : notification,
  );
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem("bznesshub_demo_notifications", JSON.stringify(updated));
    const readIds = getDemoNotificationReadIds();
    window.sessionStorage.setItem(
      "bznesshub_demo_notification_reads",
      JSON.stringify([...new Set([...readIds, notificationId])]),
    );
  }
}

export function markAllDemoNotificationsRead(userId: string, notificationIds: string[] = []) {
  const updated = getDemoNotifications().map((notification) =>
    notification.user_id === userId ? { ...notification, is_read: true } : notification,
  );
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem("bznesshub_demo_notifications", JSON.stringify(updated));
    const readIds = getDemoNotificationReadIds();
    const userNotificationIds = getDemoNotifications(userId).map((notification) => notification.id);
    window.sessionStorage.setItem(
      "bznesshub_demo_notification_reads",
      JSON.stringify([...new Set([...readIds, ...userNotificationIds, ...notificationIds])]),
    );
  }
}

export function isDemoNotificationRead(notificationId: string) {
  return getDemoNotificationReadIds().includes(notificationId);
}

function getDemoNotificationReadIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.sessionStorage.getItem("bznesshub_demo_notification_reads") ?? "[]") as string[];
  } catch {
    return [];
  }
}

export function getDemoNotifications(userId?: string): DemoNotification[] {
  if (typeof window === "undefined") return [];
  try {
    const notifications = JSON.parse(window.sessionStorage.getItem("bznesshub_demo_notifications") ?? "[]") as DemoNotification[];
    return userId ? notifications.filter((notification) => notification.user_id === userId) : notifications;
  } catch {
    return [];
  }
}

