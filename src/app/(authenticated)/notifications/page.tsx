import type { Metadata } from "next";
import { NotificationsClient } from "@/components/pages/NotificationsClient";

export const metadata: Metadata = {
  title: "Notifications — Bznesshub",
  robots: { index: false },
};

export default function NotificationsPage() {
  return <NotificationsClient />;
}
