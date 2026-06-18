"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import api from "../../../lib/api";
import { formatCurrency, cn } from "../../../lib/utils";
import useAuthStore from "../../../store/authStore";
import { getSocket } from "../../../lib/socket";

const COLORS = ["#2563EB", "#06B6D4", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6"];

export default function AnalyticsPage() {
  const [realtimeData, setRealtimeData] = useState({ activeConversations: 0, activeAgents: 0, newMessages: 0 });
  const { workspace } = useAuthStore();

  const { data: overview } = useQuery({
    queryKey: ["analytics-overview"],
    queryFn: () => api.get("/analytics/overview").then((r) => r.data.data),
    refetchInterval: 60000,
  });

  const { data: conversations } = useQuery({
    queryKey: ["analytics-conversations"],
    queryFn: () => api.get("/analytics/conversations").then((r) => r.data.data),
  });

  const { data: agents } = useQuery({
    queryKey: ["analytics-agents"],
    queryFn: () => api.get("/analytics/agents").then((r) => r.data.data),
  });

  const { data: revenue } = useQuery({
    queryKey: ["analytics-revenue"],
    queryFn: () => api.get("/analytics/revenue").then((r) => r.data.data),
  });

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const handler = (data) => setRealtimeData(data);
    socket.on("analytics:update", handler);
    return () => socket.off("analytics:update", handler);
  }, []);

  const kpis = [
    { label: "ลูกค้าทั้งหมด", value: overview?.customers || 0, icon: "👥", color: "text-primary", growth: "+12%" },
    { label: "รายได้รวม", value: formatCurrency(overview?.revenue || 0), icon: "💰", color: "text-emerald-500", growth: "+8%" },
    { label: "ออเดอร์", value: overview?.orders || 0, icon: "🛒", color: "text-cyan-500", growth: "+5%" },
    { label: "Leads ใหม่", value: overview?.leads || 0, icon: "🎯", color: "text-violet-500", growth: "+15%" },
    { label: "การสนทนา", value: overview?.conversations || 0, icon: "💬", color: "text-orange-500", growth: "+3%" },
    { label: "เวลาตอบ (นาที)", value: overview?.avgResponseTime || 0, icon: "⚡", color: "text-yellow-500", growth: "-2%" },
  ];

  const convByStatus = conversations?.byStatus || [];
  const agentStats = agents || [];
  const revenueByPlatform = revenue?.byPlatform || [];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Analytics Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">ภาพรวมธุรกิจและตัวชี้วัดสำคัญ</p>
      </div>

      {/* Realtime Banner */}
      <div className="bg-linear-to-r from-primary to-secondary rounded-2xl p-4 text-white flex items-center gap-6">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-300 rounded-full animate-pulse" />
          <span className="text-sm font-medium">Realtime</span>
        </div>
        <div className="flex gap-6">
          <RealtimeStat label="การสนทนาที่เปิดอยู่" value={realtimeData.activeConversations} />
          <RealtimeStat label="เจ้าหน้าที่ Online" value={realtimeData.activeAgents} />
          <RealtimeStat label="ข้อความใหม่ (1 ชม.)" value={realtimeData.newMessages} />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-4">
            <div className="text-2xl mb-2">{kpi.icon}</div>
            <div className={cn("text-xl font-bold", kpi.color)}>{kpi.value}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{kpi.label}</div>
            <div className={cn("text-xs font-medium mt-1", kpi.growth.startsWith("+") ? "text-emerald-500" : "text-red-500")}>
              {kpi.growth}
            </div>
          </div>
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-2 gap-6">
        {/* Conversations by Status */}
        <ChartCard title="การสนทนาตามสถานะ">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={convByStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={80} label={({ status, count }) => `${status}: ${count}`}>
                {convByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Revenue by Platform */}
        <ChartCard title="รายได้ตาม Platform">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={revenueByPlatform}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="platform" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => formatCurrency(v)} />
              <Bar dataKey="revenue" fill="#2563EB" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Agent Performance */}
      {agentStats.length > 0 && (
        <ChartCard title="ประสิทธิภาพเจ้าหน้าที่">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-border">
                <tr>
                  <th className="text-left py-2 text-xs font-medium text-muted-foreground">เจ้าหน้าที่</th>
                  <th className="text-right py-2 text-xs font-medium text-muted-foreground">การสนทนา</th>
                  <th className="text-right py-2 text-xs font-medium text-muted-foreground">เวลาตอบ</th>
                  <th className="text-right py-2 text-xs font-medium text-muted-foreground">Resolved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {agentStats.map((agent) => (
                  <tr key={agent.id}>
                    <td className="py-2 text-sm text-foreground">{agent.name}</td>
                    <td className="py-2 text-sm text-right text-muted-foreground">{agent.conversations}</td>
                    <td className="py-2 text-sm text-right text-muted-foreground">{agent.avgResponseTime} นาที</td>
                    <td className="py-2 text-sm text-right text-muted-foreground">{agent.resolved}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>
      )}
    </div>
  );
}

function RealtimeStat({ label, value }) {
  return (
    <div>
      <div className="text-xl font-bold">{value}</div>
      <div className="text-xs text-white/70">{label}</div>
    </div>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-5">
      <h3 className="font-semibold text-foreground mb-4">{title}</h3>
      {children}
    </div>
  );
}
