"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../../lib/api";
import { formatDate, generateAvatar, cn } from "../../../lib/utils";

const MODULES = ["ทั้งหมด", "auth", "customers", "conversations", "messages", "content", "team", "files", "settings"];

const ACTION_COLORS = {
  CREATE: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30",
  UPDATE: "bg-blue-100 text-blue-700 dark:bg-blue-900/30",
  DELETE: "bg-red-100 text-red-700 dark:bg-red-900/30",
  LOGIN: "bg-violet-100 text-violet-700 dark:bg-violet-900/30",
  LOGOUT: "bg-gray-100 text-gray-700 dark:bg-gray-900/30",
  INVITE: "bg-orange-100 text-orange-700 dark:bg-orange-900/30",
};

export default function AuditPage() {
  const [module, setModule] = useState("ทั้งหมด");
  const [page, setPage] = useState(1);
  const [userId, setUserId] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["audit-logs", { module, page, userId }],
    queryFn: () => api.get("/audit-logs", {
      params: {
        module: module !== "ทั้งหมด" ? module : undefined,
        userId: userId || undefined,
        page, limit: 25,
      },
    }).then((r) => r.data),
  });

  const logs = data?.data || [];
  const meta = data?.meta || {};

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Audit Log</h1>
        <p className="text-muted-foreground text-sm mt-1">บันทึกกิจกรรมทั้งหมดในระบบ</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="flex gap-1 flex-wrap">
          {MODULES.map((m) => (
            <button key={m} onClick={() => { setModule(m); setPage(1); }}
              className={cn("px-2.5 py-1.5 rounded-xl text-xs font-medium transition",
                module === m ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-border")}>
              {m}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted-foreground flex items-center ml-2">รวม {meta.total || 0} รายการ</span>
      </div>

      {/* Log Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[...Array(6)].map((_, i) => <div key={i} className="animate-pulse h-12 bg-muted rounded-xl" />)}
          </div>
        ) : (
          <table className="w-full">
            <thead className="border-b border-border bg-muted/30">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">ผู้ใช้</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Action</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Module</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">รายละเอียด</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">IP</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">เวลา</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-muted/30 transition text-xs">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-semibold flex-shrink-0">
                        {generateAvatar(log.user?.name)}
                      </div>
                      <span className="text-sm text-foreground truncate max-w-[120px]">{log.user?.name || "System"}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", ACTION_COLORS[log.action] || "bg-muted text-muted-foreground")}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{log.module}</td>
                  <td className="px-4 py-3 text-muted-foreground max-w-[200px] truncate">
                    {log.entityType} {log.entityId ? `#${log.entityId.slice(0, 8)}` : ""}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground font-mono">{log.ipAddress}</td>
                  <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{formatDate(log.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {logs.length === 0 && !isLoading && (
          <div className="text-center py-12 text-muted-foreground">
            <div className="text-4xl mb-2">📋</div>
            <p>ยังไม่มีบันทึก</p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {meta.total > 25 && (
        <div className="flex justify-center gap-2 mt-4">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-4 py-2 rounded-xl border border-border text-sm disabled:opacity-40">← ก่อนหน้า</button>
          <span className="flex items-center text-sm text-muted-foreground">หน้า {page} / {Math.ceil(meta.total / 25)}</span>
          <button onClick={() => setPage((p) => p + 1)} disabled={logs.length < 25} className="px-4 py-2 rounded-xl border border-border text-sm disabled:opacity-40">ถัดไป →</button>
        </div>
      )}
    </div>
  );
}
