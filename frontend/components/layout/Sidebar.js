"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import useUIStore from "../../store/uiStore";
import useAuthStore from "../../store/authStore";
import { cn } from "../../lib/utils";

const NAV_ITEMS = [
  {
    section: "หลัก",
    items: [
      { href: "/inbox", icon: "💬", label: "Inbox", badge: "inbox" },
      { href: "/crm", icon: "👥", label: "CRM" },
      { href: "/commerce", icon: "🛒", label: "Commerce" },
    ],
  },
  {
    section: "คอนเทนต์",
    items: [
      { href: "/content", icon: "📝", label: "Content Planner" },
      { href: "/scheduler", icon: "📅", label: "Post Scheduler" },
      { href: "/campaigns", icon: "🎯", label: "Campaigns" },
    ],
  },
  {
    section: "AI & วิเคราะห์",
    items: [
      { href: "/ai", icon: "🤖", label: "AI Assistant" },
      { href: "/analytics", icon: "📊", label: "Analytics" },
    ],
  },
  {
    section: "ระบบ",
    items: [
      { href: "/automation", icon: "⚡", label: "Automation" },
      { href: "/team", icon: "🏢", label: "Team" },
      { href: "/knowledge", icon: "📚", label: "Knowledge Base" },
      { href: "/files", icon: "📁", label: "File Manager" },
      { href: "/notifications", icon: "🔔", label: "Notifications" },
      { href: "/audit", icon: "📋", label: "Audit Log" },
      { href: "/settings", icon: "⚙️", label: "Settings" },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen } = useUIStore();
  const { user, workspace } = useAuthStore();

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 h-full z-40 bg-white dark:bg-slate-900 border-r border-border flex flex-col sidebar-transition",
        sidebarOpen ? "w-64" : "w-16"
      )}
    >
      {/* Logo */}
      <div className="h-16 flex items-center px-4 border-b border-border flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          {sidebarOpen && (
            <div className="min-w-0">
              <div className="font-bold text-sm text-foreground truncate">Social CRM</div>
              <div className="text-xs text-muted-foreground truncate">{workspace?.name}</div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2">
        {NAV_ITEMS.map((section) => (
          <div key={section.section} className="mb-4">
            {sidebarOpen && (
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-3 mb-1">
                {section.section}
              </p>
            )}
            {section.items.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={!sidebarOpen ? item.label : undefined}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors mb-0.5",
                    isActive
                      ? "bg-primary text-white"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <span className="text-base flex-shrink-0">{item.icon}</span>
                  {sidebarOpen && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* User */}
      <div className="border-t border-border p-3">
        <div className="flex items-center gap-3 px-1">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xs flex-shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>
          {sidebarOpen && (
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-foreground truncate">{user?.name}</div>
              <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
