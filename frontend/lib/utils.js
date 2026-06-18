import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount, currency = "THB") {
  if (amount == null) return "฿0";
  return new Intl.NumberFormat("th-TH", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
}

export function formatDate(date, options = {}) {
  if (!date) return "";
  return new Intl.DateTimeFormat("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...options,
  }).format(new Date(date));
}

export function formatRelativeTime(date) {
  if (!date) return "";
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "เมื่อกี้";
  if (mins < 60) return `${mins} นาทีที่แล้ว`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} ชั่วโมงที่แล้ว`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} วันที่แล้ว`;
  return formatDate(date);
}

export function getStatusColor(status) {
  const map = {
    LEAD:        "bg-blue-100 text-blue-700",
    PROSPECT:    "bg-indigo-100 text-indigo-700",
    OPPORTUNITY: "bg-violet-100 text-violet-700",
    CUSTOMER:    "bg-green-100 text-green-700",
    VIP:         "bg-amber-100 text-amber-700",
    LOST:        "bg-red-100 text-red-700",
    OPEN:        "bg-blue-100 text-blue-700",
    PENDING:     "bg-yellow-100 text-yellow-700",
    RESOLVED:    "bg-green-100 text-green-700",
    CLOSED:      "bg-slate-100 text-slate-600",
    ACTIVE:      "bg-green-100 text-green-700",
    INACTIVE:    "bg-slate-100 text-slate-600",
    IDEA:        "bg-slate-100 text-slate-600",
    DRAFT:       "bg-yellow-100 text-yellow-700",
    REVIEW:      "bg-orange-100 text-orange-700",
    APPROVED:    "bg-blue-100 text-blue-700",
    SCHEDULED:   "bg-violet-100 text-violet-700",
    PUBLISHED:   "bg-green-100 text-green-700",
    CANCELLED:   "bg-red-100 text-red-700",
  };
  return map[status] ?? "bg-slate-100 text-slate-600";
}

export function generateAvatar(name) {
  if (!name) return "?";
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

const PLATFORM_LABELS = {
  FACEBOOK_PAGE:  "Facebook Page",
  FACEBOOK_GROUP: "Facebook Group",
  INSTAGRAM:      "Instagram",
  TIKTOK:         "TikTok",
  LINE_OA:        "LINE OA",
  SHOPEE:         "Shopee",
  LAZADA:         "Lazada",
  FACEBOOK:       "Facebook",
  LINE:           "LINE",
  MANUAL:         "Manual",
};

export function getPlatformLabel(platform) {
  return PLATFORM_LABELS[platform] ?? platform ?? "Unknown";
}

export function getPlatformColor(platform) {
  const map = {
    FACEBOOK_PAGE:  "bg-blue-100 text-blue-700",
    FACEBOOK_GROUP: "bg-blue-100 text-blue-700",
    FACEBOOK:       "bg-blue-100 text-blue-700",
    INSTAGRAM:      "bg-pink-100 text-pink-700",
    TIKTOK:         "bg-slate-100 text-slate-700",
    LINE_OA:        "bg-green-100 text-green-700",
    LINE:           "bg-green-100 text-green-700",
    SHOPEE:         "bg-orange-100 text-orange-700",
    LAZADA:         "bg-violet-100 text-violet-700",
    MANUAL:         "bg-slate-100 text-slate-600",
  };
  return map[platform] ?? "bg-slate-100 text-slate-600";
}
