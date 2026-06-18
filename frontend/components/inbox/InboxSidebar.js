"use client";
import { useState } from "react";
import useInboxStore from "../../store/inboxStore";
import { cn, formatRelativeTime, getPlatformColor, getStatusColor, generateAvatar } from "../../lib/utils";

const STATUS_FILTERS = ["ทั้งหมด", "OPEN", "PENDING", "RESOLVED"];

const PLATFORMS = [
  { value: "ALL",          label: "ทั้งหมด", emoji: "🌐" },
  { value: "FACEBOOK_PAGE",label: "Facebook", emoji: "📘" },
  { value: "INSTAGRAM",    label: "Instagram", emoji: "📷" },
  { value: "LINE_OA",      label: "LINE OA",  emoji: "💚" },
  { value: "TIKTOK",       label: "TikTok",   emoji: "🎵" },
  { value: "SHOPEE",       label: "Shopee",   emoji: "🛒" },
  { value: "LAZADA",       label: "Lazada",   emoji: "🏪" },
];

const PLATFORM_DOT_COLORS = {
  FACEBOOK_PAGE:  "#1877F2",
  FACEBOOK_GROUP: "#1877F2",
  INSTAGRAM:      "#E1306C",
  TIKTOK:         "#010101",
  LINE_OA:        "#06C755",
  SHOPEE:         "#EE4D2D",
  LAZADA:         "#0F146D",
};

export default function InboxSidebar({ loading, onSelect, activeId, platformFilter, onPlatformChange }) {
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

  const activePlatform = platformFilter || "ALL";

  return (
    <div className="w-80 shrink-0 border-r border-border bg-white dark:bg-slate-900 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-foreground text-base">Inbox</h2>
          <button
            onClick={() => setShowPinned(!showPinned)}
            className={cn("text-xs px-2.5 py-1 rounded-lg transition font-medium", showPinned ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-muted/80")}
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

      {/* Platform Filter */}
      <div className="px-2 pt-2 pb-1 border-b border-border">
        <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
          {PLATFORMS.map((p) => {
            const isActive = activePlatform === p.value;
            return (
              <button
                key={p.value}
                onClick={() => onPlatformChange(p.value === "ALL" ? "" : p.value)}
                className={cn(
                  "shrink-0 flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-xl font-medium transition-all",
                  isActive
                    ? "bg-primary text-white shadow-sm"
                    : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                )}
                title={p.label}
              >
                <span className="text-sm leading-none">{p.emoji}</span>
                <span className="hidden sm:inline">{p.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex gap-1 px-2 py-2 border-b border-border overflow-x-auto">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={cn(
              "shrink-0 text-xs px-3 py-1.5 rounded-lg font-medium transition",
              statusFilter === s ? "bg-primary text-white" : "text-muted-foreground hover:bg-muted"
            )}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Conversation Count */}
      {!loading && (
        <div className="px-4 py-1.5 bg-muted/30 border-b border-border">
          <span className="text-xs text-muted-foreground">
            {filtered.length} การสนทนา
            {activePlatform !== "ALL" && (
              <span className="ml-1 text-primary font-medium">
                · {PLATFORMS.find((p) => p.value === activePlatform)?.emoji} {PLATFORMS.find((p) => p.value === activePlatform)?.label}
              </span>
            )}
          </span>
        </div>
      )}

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 space-y-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="animate-pulse flex gap-3">
                <div className="w-10 h-10 bg-muted rounded-full shrink-0" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-3.5 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <div className="text-4xl mb-3">
              {activePlatform !== "ALL"
                ? PLATFORMS.find((p) => p.value === activePlatform)?.emoji
                : "💬"}
            </div>
            <p className="text-sm font-medium">ไม่พบการสนทนา</p>
            {activePlatform !== "ALL" && (
              <p className="text-xs mt-1 text-muted-foreground/70">
                ยังไม่มีการสนทนาจาก {PLATFORMS.find((p) => p.value === activePlatform)?.label}
              </p>
            )}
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
  const platform = conv.channel?.platform;
  const dotColor = PLATFORM_DOT_COLORS[platform] || "#94a3b8";
  const platformEmoji = PLATFORMS.find((p) => p.value === platform)?.emoji || "💬";

  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full text-left px-4 py-3.5 border-b border-border/50 hover:bg-muted/40 transition-all flex items-start gap-3 group",
        isActive && "bg-primary/5 border-l-[3px] border-l-primary"
      )}
    >
      {/* Avatar with platform badge */}
      <div className="relative shrink-0">
        <div className="w-10 h-10 rounded-full bg-linear-to-br from-primary/20 to-secondary/20 flex items-center justify-center text-sm font-bold text-primary">
          {generateAvatar(conv.customer?.name)}
        </div>
        <div
          className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] border-2 border-white shadow-sm"
          style={{ backgroundColor: dotColor }}
          title={PLATFORMS.find((p) => p.value === platform)?.label}
        >
          {platformEmoji}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1 mb-0.5">
          <span className="text-sm font-semibold text-foreground truncate leading-snug">
            {conv.customer?.name || "Unknown"}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {conv.unreadCount > 0 && (
              <span className="min-w-4.5 h-4.5 px-1 bg-primary text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                {conv.unreadCount}
              </span>
            )}
            <span className="text-[10px] text-muted-foreground whitespace-nowrap">
              {conv.lastMessageAt ? formatRelativeTime(conv.lastMessageAt) : ""}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={cn("text-[10px] px-1.5 py-0.5 rounded-md font-semibold shrink-0", getStatusColor(conv.status))}>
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
