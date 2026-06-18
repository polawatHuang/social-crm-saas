"use client";
import { useState } from "react";
import useInboxStore from "../../store/inboxStore";
import { cn, formatRelativeTime, getPlatformColor, getPlatformLabel, getStatusColor, generateAvatar } from "../../lib/utils";

const STATUS_FILTERS = ["ทั้งหมด", "OPEN", "PENDING", "RESOLVED"];
const PLATFORM_ICONS = {
  FACEBOOK_PAGE: "f",
  FACEBOOK_GROUP: "F",
  INSTAGRAM: "📷",
  TIKTOK: "🎵",
  LINE_OA: "L",
  SHOPEE: "🛒",
  LAZADA: "🏪",
};

export default function InboxSidebar({ loading, onSelect, activeId }) {
  const { conversations } = useInboxStore();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ทั้งหมด");
  const [showPinned, setShowPinned] = useState(false);

  const filtered = conversations.filter((c) => {
    const matchSearch =
      !search ||
      c.customer?.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.messages?.[0]?.content?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "ทั้งหมด" || c.status === statusFilter;
    const matchPinned = !showPinned || c.isPinned;
    return matchSearch && matchStatus && matchPinned;
  });

  return (
    <div className="w-80 flex-shrink-0 border-r border-border bg-white dark:bg-slate-900 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-foreground">Inbox</h2>
          <button
            onClick={() => setShowPinned(!showPinned)}
            className={cn("text-xs px-2 py-1 rounded-lg transition", showPinned ? "bg-primary text-white" : "bg-muted text-muted-foreground")}
          >
            📌 Pinned
          </button>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ค้นหาการสนทนา..."
          className="w-full px-3 py-2 rounded-xl border border-input bg-muted text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>

      {/* Status Filter */}
      <div className="flex gap-1 p-2 border-b border-border overflow-x-auto">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={cn(
              "flex-shrink-0 text-xs px-3 py-1.5 rounded-lg font-medium transition",
              statusFilter === s ? "bg-primary text-white" : "text-muted-foreground hover:bg-muted"
            )}
          >
            {s}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse flex gap-3">
                <div className="w-10 h-10 bg-muted rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground text-sm">
            ไม่พบการสนทนา
          </div>
        ) : (
          filtered.map((conv) => (
            <ConvItem
              key={conv.id}
              conv={conv}
              isActive={conv.id === activeId}
              onClick={() => onSelect(conv)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function ConvItem({ conv, isActive, onClick }) {
  const lastMsg = conv.messages?.[0];
  const platformColor = getPlatformColor(conv.channel?.platform);

  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full text-left p-4 border-b border-border/50 hover:bg-muted/50 transition flex items-start gap-3",
        isActive && "bg-primary/5 border-l-2 border-l-primary"
      )}
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        <div className="w-10 h-10 rounded-full bg-linear-to-br from-primary/20 to-secondary/20 flex items-center justify-center text-sm font-semibold text-primary">
          {generateAvatar(conv.customer?.name)}
        </div>
        {conv.channel?.platform && (
          <div
            className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-white text-[8px] font-bold"
            style={{ backgroundColor: platformColor }}
          >
            {PLATFORM_ICONS[conv.channel.platform] || "•"}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <span className="text-sm font-medium text-foreground truncate">{conv.customer?.name || "Unknown"}</span>
          <div className="flex items-center gap-1 flex-shrink-0">
            {conv.unreadCount > 0 && (
              <span className="w-5 h-5 bg-primary text-white text-xs rounded-full flex items-center justify-center font-bold">
                {conv.unreadCount}
              </span>
            )}
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              {conv.lastMessageAt ? formatRelativeTime(conv.lastMessageAt) : ""}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className={cn("text-xs px-1.5 py-0.5 rounded-md font-medium", getStatusColor(conv.status))}>
            {conv.status}
          </span>
          <span className="text-xs text-muted-foreground truncate">
            {lastMsg?.content || "ไม่มีข้อความ"}
          </span>
        </div>
      </div>
    </button>
  );
}
