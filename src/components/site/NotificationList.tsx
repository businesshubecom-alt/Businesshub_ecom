"use client";

import { useQueryClient } from "@tanstack/react-query";
import { BellOff } from "lucide-react";
import { useMe } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "./bits";
import { timeAgo, useNotifications, useOpenNotification } from "./NotificationBell";
import { markAllDemoNotificationsRead } from "@/lib/demo-session";

/** The person's notification history with read and unread state. */
export function NotificationList({ limit = 100, compact = false }: { limit?: number; compact?: boolean }) {
  const { data, isLoading } = useNotifications(limit);
  const open = useOpenNotification();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const markAll = async () => {
    if (me?.id) {
      markAllDemoNotificationsRead(
        me.id,
        data?.items.map((notification) => notification.id),
      );
      void qc.invalidateQueries({ queryKey: ["notifications"] });
    }
  };
  if (isLoading) return <Skeleton className="h-40 w-full" />;
  if (!data?.items.length)
    return <EmptyState icon={BellOff} title="No notifications yet" text="Updates about your account will show up here." />;
  return (
    <div className="rounded-xl border bg-card shadow-card">
      {!compact ? (
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <p className="text-sm text-muted-foreground">{data.unread} unread</p>
          <Button size="sm" variant="outline" disabled={data.unread === 0} onClick={() => void markAll()}>
            Mark all as read
          </Button>
        </div>
      ) : null}
      <ul>
        {data.items.map((n) => (
          <li key={n.id} className="border-b last:border-0">
            <button
              onClick={() => void open(n)}
              className={cn("flex w-full gap-3 px-4 py-3 text-left hover:bg-muted", !n.is_read && "bg-info/5")}
            >
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.is_read ? "bg-transparent" : "bg-info")} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{n.title}</span>
                {n.body ? <span className="mt-0.5 block text-sm text-muted-foreground">{n.body}</span> : null}
                <span className="mt-1 block text-xs text-muted-foreground">{timeAgo(n.created_at)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
