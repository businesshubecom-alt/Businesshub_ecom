"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { useMe } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  getDemoNotifications,
  getDemoSellerApproved,
  isDemoNotificationRead,
  markDemoNotificationRead,
} from "@/lib/demo-session";
import { demoNotifications } from "@/lib/demo-data";

export function useNotifications(limit: number) {
  const { data: me } = useMe();
  return useQuery({
    queryKey: ["notifications", me?.id, limit],
    enabled: !!me,
    refetchInterval: 60_000,
    queryFn: async () => {
      const dynamic = getDemoNotifications(me?.id);
      const demoSellerOwner =
        me?.id === "demo-seller" || (me?.id === "demo-customer" && getDemoSellerApproved());
      const allItems = [
        ...dynamic,
        ...demoNotifications
          .filter(
            (notification) =>
              notification.user_id === me?.id ||
              (notification.user_id === "demo-seller" && demoSellerOwner),
          )
          .map((notification) => ({
            ...notification,
            user_id: me?.id ?? notification.user_id,
            is_read: notification.is_read || isDemoNotificationRead(notification.id),
          })),
      ].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
      return {
        items: allItems.slice(0, limit),
        unread: allItems.filter((notification) => !notification.is_read).length,
      };
    },
  });
}

export function timeAgo(s: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(s).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)} h ago`;
  return `${Math.round(mins / 1440)} d ago`;
}

export function useOpenNotification() {
  const qc = useQueryClient();
  const router = useRouter();
  const { data: me } = useMe();
  return async (n: { id: string; link: string | null; is_read: boolean }) => {
    if (!n.is_read && me?.id) {
      markDemoNotificationRead(me.id, n.id);
      void qc.invalidateQueries({ queryKey: ["notifications"] });
    }
    if (n.link) router.push(n.link);
  };
}

export function NotificationBell({ className }: { className?: string }) {
  const { data } = useNotifications(8);
  const open = useOpenNotification();
  const unread = data?.unread ?? 0;
  return (
    <Popover>
      <PopoverTrigger
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        className={cn(
          "relative flex size-9 items-center justify-center rounded-full border border-transparent transition-all duration-200 hover:scale-105 hover:border-white/15 hover:bg-white/12 active:scale-95",
          className,
        )}
      >
        <Bell className="size-5" />
        {unread > 0 ? (
          <span className="absolute -top-0.5 -right-0.5 flex min-w-4.5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-brand-foreground">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b px-4 py-3">
          <p className="font-semibold">Notifications</p>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {data?.items.length ? (
            data.items.map((n) => (
              <button
                key={n.id}
                onClick={() => void open(n)}
                className={cn("block w-full border-b px-4 py-3 text-left last:border-0 hover:bg-muted", !n.is_read && "bg-info/5")}
              >
                <p className="flex items-center gap-2 text-sm font-medium">
                  {!n.is_read ? <span className="size-2 shrink-0 rounded-full bg-info" /> : null}
                  <span className="min-w-0 truncate">{n.title}</span>
                </p>
                <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{n.body}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{timeAgo(n.created_at)}</p>
              </button>
            ))
          ) : (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">You have no notifications yet.</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
