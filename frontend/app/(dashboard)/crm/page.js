"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import api from "../../../lib/api";
import { formatCurrency, formatRelativeTime, getStatusColor, generateAvatar, cn } from "../../../lib/utils";

const VIEWS = ["list", "pipeline"];

export default function CRMPage() {
  const [view, setView] = useState("list");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["customers", { search, page }],
    queryFn: () => api.get("/customers", { params: { search, page, limit: 20 } }).then((r) => r.data),
  });

  const customers = data?.data || [];
  const meta = data?.meta || {};

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">CRM</h1>
          <p className="text-muted-foreground text-sm mt-1">จัดการข้อมูลลูกค้าและ Pipeline</p>
        </div>
        <button className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition">
          + เพิ่มลูกค้า
        </button>
      </div>

      {/* View Toggle + Search */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex bg-muted rounded-xl p-1">
          {VIEWS.map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn("px-3 py-1.5 rounded-lg text-sm font-medium transition", view === v ? "bg-white dark:bg-slate-800 shadow text-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              {v === "list" ? "📋 รายการ" : "🎯 Pipeline"}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="ค้นหาลูกค้า..."
          className="flex-1 max-w-xs px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        <span className="text-sm text-muted-foreground">ทั้งหมด {meta.total || 0} คน</span>
      </div>

      {view === "list" ? (
        <CustomerTable customers={customers} loading={isLoading} />
      ) : (
        <PipelineView />
      )}

      {/* Pagination */}
      {meta.total > 20 && (
        <div className="flex justify-center gap-2 mt-6">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-4 py-2 rounded-xl border border-border text-sm disabled:opacity-40 hover:bg-muted transition">← ก่อนหน้า</button>
          <span className="flex items-center text-sm text-muted-foreground">หน้า {page}</span>
          <button onClick={() => setPage((p) => p + 1)} disabled={customers.length < 20} className="px-4 py-2 rounded-xl border border-border text-sm disabled:opacity-40 hover:bg-muted transition">ถัดไป →</button>
        </div>
      )}
    </div>
  );
}

function CustomerTable({ customers, loading }) {
  if (loading) return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-6 space-y-4">
      {[...Array(5)].map((_, i) => <div key={i} className="animate-pulse h-12 bg-muted rounded-xl" />)}
    </div>
  );

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border overflow-hidden">
      <table className="w-full">
        <thead className="border-b border-border bg-muted/30">
          <tr>
            <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">ลูกค้า</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">ติดต่อ</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Stage</th>
            <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase">LTV</th>
            <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase">ออเดอร์</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">กิจกรรม</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {customers.map((c) => (
            <tr key={c.id} className="hover:bg-muted/30 transition">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xs flex-shrink-0">
                    {generateAvatar(c.name)}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-foreground">{c.name}</div>
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {c.tags?.slice(0, 2).map((t) => (
                        <span key={t.tag} className="text-xs px-1.5 py-0.5 bg-primary/10 text-primary rounded-full">{t.tag}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 text-sm text-muted-foreground">
                <div>{c.phone}</div>
                <div className="text-xs">{c.email}</div>
              </td>
              <td className="px-4 py-3">
                {c.lead && (
                  <span className={cn("text-xs px-2 py-1 rounded-lg font-medium", getStatusColor(c.lead.stage))}>
                    {c.lead.stage}
                  </span>
                )}
              </td>
              <td className="px-4 py-3 text-sm text-right font-medium">{formatCurrency(c.lifetimeValue)}</td>
              <td className="px-4 py-3 text-sm text-right text-muted-foreground">{c._count?.orders || 0}</td>
              <td className="px-4 py-3 text-xs text-muted-foreground">
                {c.lastActivityAt ? formatRelativeTime(c.lastActivityAt) : "-"}
              </td>
              <td className="px-4 py-3">
                <Link href={`/crm/${c.id}`} className="text-xs px-2.5 py-1.5 rounded-lg bg-muted text-foreground hover:bg-border transition">
                  ดูโปรไฟล์
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {customers.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <div className="text-4xl mb-2">👥</div>
          <p>ยังไม่มีลูกค้า</p>
        </div>
      )}
    </div>
  );
}

function PipelineView() {
  const STAGES = ["LEAD", "PROSPECT", "OPPORTUNITY", "CUSTOMER", "VIP", "LOST"];
  const { data } = useQuery({
    queryKey: ["leads"],
    queryFn: () => api.get("/leads").then((r) => r.data.data),
  });

  const leads = data || [];

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {STAGES.map((stage) => {
        const stageLeads = leads.filter((l) => l.stage === stage);
        return (
          <div key={stage} className="flex-shrink-0 w-64">
            <div className="flex items-center justify-between mb-3">
              <span className={cn("text-xs font-semibold px-2 py-1 rounded-lg", getStatusColor(stage))}>
                {stage}
              </span>
              <span className="text-xs text-muted-foreground">{stageLeads.length}</span>
            </div>
            <div className="space-y-2">
              {stageLeads.map((lead) => (
                <div key={lead.id} className="bg-white dark:bg-slate-800 rounded-xl border border-border p-3 hover:shadow-md transition cursor-pointer">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-semibold">
                      {generateAvatar(lead.customer?.name)}
                    </div>
                    <span className="text-sm font-medium text-foreground truncate">{lead.customer?.name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{lead.customer?.phone}</span>
                    <div className="flex items-center gap-1">
                      <div className="w-12 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${lead.score}%` }} />
                      </div>
                      <span className="text-xs font-medium text-primary">{lead.score}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
