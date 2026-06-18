"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useUIStore from "../../store/uiStore";
import useAuthStore from "../../store/authStore";
import useNotificationStore from "../../store/notificationStore";
import api from "../../lib/api";
import { cn } from "../../lib/utils";

export default function TopBar({ title }) {
  const router = useRouter();
  const { toggleSidebar, sidebarOpen, toggleAiPanel } = useUIStore();
  const { user, logout } = useAuthStore();
  const { unreadCount } = useNotificationStore();
  const [showMenu, setShowMenu] = useState(false);

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {}
    logout();
    router.push("/login");
  };

  return (
    <header className="h-16 flex items-center justify-between px-4 border-b border-border bg-white dark:bg-slate-900 flex-shrink-0">
      {/* Left */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-xl hover:bg-muted transition text-muted-foreground"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        {title && <h1 className="text-lg font-semibold text-foreground">{title}</h1>}
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">
        {/* AI Copilot Button */}
        <button
          onClick={toggleAiPanel}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-linear-to-r from-primary to-secondary text-white text-sm font-medium hover:opacity-90 transition"
        >
          <span>✨</span>
          <span className="hidden sm:inline">AI Copilot</span>
        </button>

        {/* Notifications */}
        <Link
          href="/notifications"
          className="relative p-2 rounded-xl hover:bg-muted transition text-muted-foreground"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Link>

        {/* User Menu */}
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="flex items-center gap-2 p-1 pr-3 rounded-xl hover:bg-muted transition"
          >
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xs">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <span className="text-sm font-medium text-foreground hidden sm:inline">
              {user?.name?.split(" ")[0]}
            </span>
          </button>

          {showMenu && (
            <div
              className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-border z-50 py-1"
              onBlur={() => setShowMenu(false)}
            >
              <Link
                href="/settings"
                className="flex items-center gap-2 px-4 py-2 text-sm text-foreground hover:bg-muted transition"
                onClick={() => setShowMenu(false)}
              >
                <span>⚙️</span> ตั้งค่า
              </Link>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950 transition"
              >
                <span>🚪</span> ออกจากระบบ
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
