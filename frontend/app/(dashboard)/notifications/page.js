"use client";
import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../../lib/api";
import useNotificationStore from "../../../store/notificationStore";
import { formatRelativeTime, cn } from "../../../lib/utils";

const TYPE_ICONS = {
  message: "💬",
  lead: "🎯",
  order: "🛒",
  content: "📝",
  team: "👥",
  system: "⚙️",
  mention: "📣",
};

export default function NotificationsPage() {
  const qc = useQueryClient();
  const { setNotifications, setUnreadCount } = useNotificationStore();

  const { data, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.get("/notifications").then((r) => r.data),
  });

  useEffect(() => {
    if (data?.data) {
      setNotifications(data.data);
      setUnreadCount(data.data.filter((n) => !n.isRead).length);
    }
  }, [data]);

  const markReadMutation = useMutation({
    mutationFn: (id) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries(["notifications"]),
  });

  const markAllMutation = useMutation({
    mutationFn: () => api.patch("/notifications/read-all"),
    onSuccess: () => {
      qc.invalidateQueries(["notifications"]);
      setUnreadCount(0);
    },
  });

  const notifications = data?.data || [];
  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">การแจ้งเตือน</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {unread > 0 ? `${unread} รายการที่ยังไม่ได้อ่าน` : "อ่านทั้งหมดแล้ว"}
          </p>
        </div>
        {unread > 0 && (
          <button
            onClick={() => markAllMutation.mutate()}
            disabled={markAllMutation.isPending}
            className="text-sm px-4 py-2 rounded-xl bg-muted text-muted-foreground hover:bg-border transition"
          >
            ✓ อ่านทั้งหมด
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <div key={i} className="animate-pulse h-16 bg-muted rounded-2xl" />)}
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-border">
          <div className="text-5xl mb-3">🔔</div>
          <h3 className="text-lg font-semibold text-foreground mb-1">ไม่มีการแจ้งเตือน</h3>
          <p className="text-muted-foreground text-sm">การแจ้งเตือนใหม่จะปรากฏที่นี่</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.isRead && markReadMutation.mutate(n.id)}
              className={cn(
                "bg-white dark:bg-slate-900 rounded-2xl border border-border p-4 flex items-start gap-4 cursor-pointer hover:bg-muted/30 transition",
                !n.isRead && "border-primary/30 bg-primary/3"
              )}
            >
              <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-lg flex-shrink-0",
                !n.isRead ? "bg-primary/10" : "bg-muted")}>
                {TYPE_ICONS[n.type] || "🔔"}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className={cn("text-sm font-medium", !n.isRead ? "text-foreground" : "text-muted-foreground")}>
                    {n.title}
                  </h4>
                  {!n.isRead && <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0" />}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.body}</p>
                <p className="text-xs text-muted-foreground mt-1">{formatRelativeTime(n.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
