"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../../lib/api";
import { formatDate, cn } from "../../../lib/utils";

const TRIGGERS = [
  { value: "NEW_MESSAGE", label: "📨 ข้อความใหม่" },
  { value: "NEW_LEAD", label: "🎯 Lead ใหม่" },
  { value: "ORDER_PLACED", label: "🛒 มีออเดอร์ใหม่" },
  { value: "CONVERSATION_RESOLVED", label: "✅ ปิดการสนทนา" },
  { value: "LEAD_STAGE_CHANGED", label: "🔄 เปลี่ยน Stage" },
  { value: "KEYWORD_MATCH", label: "🔍 ตรงคีย์เวิร์ด" },
];

const ACTIONS = [
  { value: "SEND_MESSAGE", label: "💬 ส่งข้อความอัตโนมัติ" },
  { value: "ASSIGN_AGENT", label: "👤 มอบหมายเจ้าหน้าที่" },
  { value: "ADD_TAG", label: "🏷️ เพิ่ม Tag" },
  { value: "UPDATE_LEAD_STAGE", label: "📊 เปลี่ยน Lead Stage" },
  { value: "SEND_NOTIFICATION", label: "🔔 ส่งการแจ้งเตือน" },
  { value: "CREATE_TASK", label: "📝 สร้าง Task" },
];

export default function AutomationPage() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", trigger: "NEW_MESSAGE", actions: [{ type: "SEND_MESSAGE", config: { message: "" } }] });

  const { data, isLoading } = useQuery({
    queryKey: ["automations"],
    queryFn: () => api.get("/automations").then((r) => r.data.data),
  });

  const createMutation = useMutation({
    mutationFn: (d) => api.post("/automations", d),
    onSuccess: () => { qc.invalidateQueries(["automations"]); setShowForm(false); },
  });

  const toggleMutation = useMutation({
    mutationFn: (id) => api.post(`/automations/${id}/toggle`),
    onSuccess: () => qc.invalidateQueries(["automations"]),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/automations/${id}`),
    onSuccess: () => qc.invalidateQueries(["automations"]),
  });

  const workflows = data || [];

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Automation Workflow</h1>
          <p className="text-muted-foreground text-sm mt-1">ตั้งค่าการทำงานอัตโนมัติ</p>
        </div>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition">
          + สร้าง Workflow
        </button>
      </div>

      {/* Workflows List */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="animate-pulse h-20 bg-muted rounded-2xl" />)}
        </div>
      ) : workflows.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-border">
          <div className="text-5xl mb-3">⚙️</div>
          <h3 className="text-lg font-semibold text-foreground mb-1">ยังไม่มี Workflow</h3>
          <p className="text-muted-foreground text-sm">สร้าง Workflow เพื่อทำงานอัตโนมัติ</p>
        </div>
      ) : (
        <div className="space-y-3">
          {workflows.map((wf) => (
            <div key={wf.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-5 flex items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="font-semibold text-foreground">{wf.name}</h3>
                  <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium",
                    wf.isActive ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30" : "bg-muted text-muted-foreground")}>
                    {wf.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{TRIGGERS.find((t) => t.value === wf.trigger)?.label || wf.trigger}</span>
                  <span>→</span>
                  {(wf.actions || []).map((a, i) => (
                    <span key={i}>{ACTIONS.find((ac) => ac.value === a.type)?.label || a.type}</span>
                  ))}
                </div>
                <div className="text-xs text-muted-foreground mt-1">สร้างเมื่อ {formatDate(wf.createdAt)}</div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => toggleMutation.mutate(wf.id)}
                  className={cn("px-3 py-1.5 rounded-xl text-xs font-medium transition",
                    wf.isActive ? "bg-muted text-muted-foreground hover:bg-border" : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200")}
                >
                  {wf.isActive ? "หยุด" : "เปิดใช้"}
                </button>
                <button
                  onClick={() => { if (confirm("ลบ workflow นี้?")) deleteMutation.mutate(wf.id); }}
                  className="px-3 py-1.5 rounded-xl text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition"
                >
                  ลบ
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Workflow Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-foreground">สร้าง Workflow ใหม่</h2>
              <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>

            <div className="space-y-5">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">ชื่อ Workflow</label>
                <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="เช่น: ตอบกลับอัตโนมัติ" />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-2 block">🎯 Trigger (เมื่อ...)</label>
                <div className="grid grid-cols-2 gap-2">
                  {TRIGGERS.map((t) => (
                    <button key={t.value} onClick={() => setForm((f) => ({ ...f, trigger: t.value }))}
                      className={cn("p-2.5 rounded-xl border text-left text-xs font-medium transition",
                        form.trigger === t.value ? "bg-primary/10 border-primary text-primary" : "border-border text-muted-foreground hover:border-primary/40")}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-2 block">⚡ Action (แล้ว...)</label>
                <div className="grid grid-cols-2 gap-2">
                  {ACTIONS.map((a) => {
                    const isSelected = form.actions[0]?.type === a.value;
                    return (
                      <button key={a.value}
                        onClick={() => setForm((f) => ({ ...f, actions: [{ type: a.value, config: {} }] }))}
                        className={cn("p-2.5 rounded-xl border text-left text-xs font-medium transition",
                          isSelected ? "bg-primary/10 border-primary text-primary" : "border-border text-muted-foreground hover:border-primary/40")}>
                        {a.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {form.actions[0]?.type === "SEND_MESSAGE" && (
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">ข้อความที่จะส่ง</label>
                  <textarea
                    value={form.actions[0]?.config?.message || ""}
                    onChange={(e) => setForm((f) => ({ ...f, actions: [{ type: "SEND_MESSAGE", config: { message: e.target.value } }] }))}
                    rows={3} placeholder="พิมพ์ข้อความ..."
                    className="w-full resize-none px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-2 mt-6">
              <button onClick={() => setShowForm(false)} className="flex-1 py-2 rounded-xl border border-border text-sm text-muted-foreground">ยกเลิก</button>
              <button onClick={() => createMutation.mutate(form)}
                disabled={!form.name || !form.trigger || createMutation.isPending}
                className="flex-1 py-2 rounded-xl bg-primary text-white text-sm font-medium disabled:opacity-40">
                {createMutation.isPending ? "กำลังสร้าง..." : "สร้าง"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
