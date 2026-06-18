"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useAuthStore from "../../store/authStore";
import useUIStore from "../../store/uiStore";
import Sidebar from "../../components/layout/Sidebar";
import TopBar from "../../components/layout/TopBar";
import AICopilot from "../../components/layout/AICopilot";
import { cn } from "../../lib/utils";

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { sidebarOpen } = useUIStore();
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
    if (!isAuthenticated()) {
      router.push("/login");
    }
  }, []);

  if (!hasMounted || !isAuthenticated()) return null;

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      <div
        className={cn(
          "flex flex-col flex-1 min-w-0 sidebar-transition",
          sidebarOpen ? "ml-64" : "ml-16"
        )}
      >
        <TopBar />
        <main className="flex-1 overflow-y-auto bg-muted/30">
          {children}
        </main>
      </div>
      <AICopilot />
    </div>
  );
}
