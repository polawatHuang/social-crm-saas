"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../../lib/api";
import { formatDate, getStatusColor, cn } from "../../../lib/utils";

const STATUSES = ["IDEA", "DRAFT", "REVIEW", "APPROVED", "SCHEDULED", "PUBLISHED", "CANCELLED"];
const PLATFORMS = ["FACEBOOK_PAGE", "INSTAGRAM", "TIKTOK", "LINE_OA"];
const VIEWS = ["kanban", "list"];

const PLATFORM_LABELS = {
  FACEBOOK_PAGE: "Facebook",
  INSTAGRAM: "Instagram",
  TIKTOK: "TikTok",
  LINE_OA: "LINE OA",
};

export default function ContentPage() {
  const qc = useQueryClient();
  const [view, setView] = useState("kanban");
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [form, setForm] = useState({
    title: "", contentType: "POST", platform: "FACEBOOK_PAGE",
    caption: "", hashtags: "", scheduledAt: "",
  });

  const { data } = useQuery({
    queryKey: ["content"],
    queryFn: () => api.get("/content-plans").then((r) => r.data.data),
  });

  const plans = data || [];

  const createMutation = useMutation({
    mutationFn: (d) => api.post("/content-plans", d),
    onSuccess: () => { qc.invalidateQueries(["content"]); setShowForm(false); resetForm(); },
  });

  const submitMutation = useMutation({
    mutationFn: (id) => api.post(`/content-plans/${id}/submit`),
    onSuccess: () => qc.invalidateQueries(["content"]),
  });

  const approveMutation = useMutation({
    mutationFn: (id) => api.post(`/content-plans/${id}/approve`),
    onSuccess: () => qc.invalidateQueries(["content"]),
  });

  const resetForm = () => setForm({ title: "", contentType: "POST", platform: "FACEBOOK_PAGE", caption: "", hashtags: "", scheduledAt: "" });

  const generateCaption = async () => {
    setAiLoading(true);
    try {
      const res = await api.post("/ai/generate-caption", { topic: form.title, platform: form.platform });
      setForm((f) => ({ ...f, caption: res.data.data.caption }));
    } finally { setAiLoading(false); }
  };

  const generateHashtags = async () => {
    setAiLoading(true);
    try {
      const res = await api.post("/ai/generate-hashtags", { topic: form.title, platform: form.platform });
      setForm((f) => ({ ...f, hashtags: res.data.data.hashtags }));
    } finally { setAiLoading(false); }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Content Planner</h1>
          <p className="text-muted-foreground text-sm mt-1">วางแผนและจัดการคอนเทนต์</p>
        </div>
        <div className="flex gap-2">
          <div className="flex bg-muted rounded-xl p-1">
            {VIEWS.map((v) => (
              <button key={v} onClick={() => setView(v)}
                className={cn("px-3 py-1.5 rounded-lg text-sm font-medium transition", view === v ? "bg-white dark:bg-slate-800 shadow text-foreground" : "text-muted-foreground")}
              >
                {v === "kanban" ? "🗂️ Kanban" : "📋 รายการ"}
              </button>
            ))}
          </div>
          <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition">
            + สร้างคอนเทนต์
          </button>
        </div>
      </div>

      {view === "kanban" ? (
        <KanbanView plans={plans} onSubmit={(id) => submitMutation.mutate(id)} onApprove={(id) => approveMutation.mutate(id)} />
      ) : (
        <ListView plans={plans} onSubmit={(id) => submitMutation.mutate(id)} onApprove={(id) => approveMutation.mutate(id)} />
      )}

      {/* Create Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-foreground">สร้างคอนเทนต์ใหม่</h2>
              <button onClick={() => { setShowForm(false); resetForm(); }} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">หัวข้อ *</label>
                <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="ชื่อคอนเทนต์..." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Platform</label>
                  <select value={form.platform} onChange={(e) => setForm((f) => ({ ...f, platform: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none">
                    {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">ประเภท</label>
                  <select value={form.contentType} onChange={(e) => setForm((f) => ({ ...f, contentType: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none">
                    {["POST", "STORY", "REEL", "VIDEO", "CAROUSEL"].map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-muted-foreground">Caption</label>
                  <button onClick={generateCaption} disabled={aiLoading || !form.title}
                    className="text-xs px-2 py-1 rounded-lg bg-linear-to-r from-primary to-secondary text-white disabled:opacity-50">
                    ✨ AI Generate
                  </button>
                </div>
                <textarea value={form.caption} onChange={(e) => setForm((f) => ({ ...f, caption: e.target.value }))}
                  rows={4} className="w-full resize-none px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="Caption สำหรับโพสต์..." />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-muted-foreground">Hashtags</label>
                  <button onClick={generateHashtags} disabled={aiLoading || !form.title}
                    className="text-xs px-2 py-1 rounded-lg bg-linear-to-r from-primary to-secondary text-white disabled:opacity-50">
                    ✨ AI Hashtags
                  </button>
                </div>
                <input value={form.hashtags} onChange={(e) => setForm((f) => ({ ...f, hashtags: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="#hashtag1 #hashtag2..." />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">วันที่กำหนด</label>
                <input type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button onClick={() => { setShowForm(false); resetForm(); }} className="flex-1 py-2 rounded-xl border border-border text-sm text-muted-foreground hover:bg-muted transition">ยกเลิก</button>
              <button onClick={() => createMutation.mutate(form)} disabled={!form.title || createMutation.isPending}
                className="flex-1 py-2 rounded-xl bg-primary text-white text-sm font-medium disabled:opacity-40 hover:bg-primary/90 transition">
                {createMutation.isPending ? "กำลังสร้าง..." : "สร้าง"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KanbanView({ plans, onSubmit, onApprove }) {
  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {STATUSES.map((status) => {
        const statusPlans = plans.filter((p) => p.status === status);
        return (
          <div key={status} className="flex-shrink-0 w-60">
            <div className="flex items-center justify-between mb-3">
              <span className={cn("text-xs font-semibold px-2 py-1 rounded-lg", getStatusColor(status))}>{status}</span>
              <span className="text-xs text-muted-foreground">{statusPlans.length}</span>
            </div>
            <div className="space-y-2">
              {statusPlans.map((plan) => (
                <ContentCard key={plan.id} plan={plan} onSubmit={onSubmit} onApprove={onApprove} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ListView({ plans, onSubmit, onApprove }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border overflow-hidden">
      <table className="w-full">
        <thead className="border-b border-border bg-muted/30">
          <tr>
            <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">หัวข้อ</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Platform</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Status</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">กำหนด</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {plans.map((plan) => (
            <tr key={plan.id} className="hover:bg-muted/30 transition">
              <td className="px-4 py-3 text-sm font-medium text-foreground">{plan.title}</td>
              <td className="px-4 py-3 text-sm text-muted-foreground">{PLATFORM_LABELS[plan.platform] || plan.platform}</td>
              <td className="px-4 py-3">
                <span className={cn("text-xs px-2 py-1 rounded-lg font-medium", getStatusColor(plan.status))}>{plan.status}</span>
              </td>
              <td className="px-4 py-3 text-xs text-muted-foreground">{plan.scheduledAt ? formatDate(plan.scheduledAt) : "-"}</td>
              <td className="px-4 py-3 flex gap-2">
                {plan.status === "DRAFT" && (
                  <button onClick={() => onSubmit(plan.id)} className="text-xs px-2 py-1 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition">ส่ง Review</button>
                )}
                {plan.status === "REVIEW" && (
                  <button onClick={() => onApprove(plan.id)} className="text-xs px-2 py-1 rounded-lg bg-green-100 text-green-700 hover:bg-green-200 transition">อนุมัติ</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {plans.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <div className="text-4xl mb-2">📝</div>
          <p>ยังไม่มีคอนเทนต์</p>
        </div>
      )}
    </div>
  );
}

function ContentCard({ plan, onSubmit, onApprove }) {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-border p-3">
      <div className="text-sm font-medium text-foreground mb-1 truncate">{plan.title}</div>
      <div className="text-xs text-muted-foreground mb-2">{PLATFORM_LABELS[plan.platform] || plan.platform}</div>
      {plan.caption && <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{plan.caption}</p>}
      {plan.scheduledAt && <div className="text-xs text-muted-foreground mb-2">📅 {formatDate(plan.scheduledAt)}</div>}
      <div className="flex gap-1">
        {plan.status === "DRAFT" && (
          <button onClick={() => onSubmit(plan.id)} className="text-xs px-2 py-1 rounded-lg bg-primary/10 text-primary flex-1">ส่ง Review</button>
        )}
        {plan.status === "REVIEW" && (
          <button onClick={() => onApprove(plan.id)} className="text-xs px-2 py-1 rounded-lg bg-green-100 text-green-700 flex-1">อนุมัติ</button>
        )}
      </div>
    </div>
  );
}
