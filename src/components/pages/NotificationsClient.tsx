"use client";

import { useEffect, useState } from "react";
import { DashboardShell, adminDashboardNav, sellerDashboardNav } from "@/components/site/Dashboard";
import { Container, SiteLayout } from "@/components/site/SiteLayout";
import { PageTitle } from "@/components/site/bits";
import { NotificationList } from "@/components/site/NotificationList";
import { useMe } from "@/lib/auth";
import { getDemoRole, getDemoSellerApproved } from "@/lib/demo-session";

function NotificationsContent() {
  return (
    <div className="max-w-4xl">
      <PageTitle title="Notifications" text="Everything that has happened on your account." />
      <NotificationList />
    </div>
  );
}

export function NotificationsClient() {
  const { data: me } = useMe();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const demoRole = mounted ? getDemoRole() : null;
  const isAdmin = me?.isAdmin ?? demoRole === "admin";
  const isSeller = me?.isSeller ?? (demoRole === "seller" || (demoRole === "customer" && getDemoSellerApproved()));

  if (isAdmin) {
    return (
      <DashboardShell variant="admin" nav={adminDashboardNav}>
        <NotificationsContent />
      </DashboardShell>
    );
  }
  if (isSeller) {
    return (
      <DashboardShell variant="seller" nav={sellerDashboardNav}>
        <NotificationsContent />
      </DashboardShell>
    );
  }
  return (
    <SiteLayout>
      <Container className="max-w-3xl">
        <NotificationsContent />
      </Container>
    </SiteLayout>
  );
}
