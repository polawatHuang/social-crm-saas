"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../../lib/api";
import { formatDate, cn } from "../../../lib/utils";

const STATUSES = ["DRAFT", "ACTIVE", "PAUSED", "COMPLETED", "CANCELLED"];
const TYPES = ["AWARENESS", "ENGAGEMENT", "CONVERSION", "RETENTION", "PROMOTION"];

const STATUS_COLORS = {
  DRAFT:     "bg-slate-100 text-slate-600",
  ACTIVE:    "bg-green-100 text-green-700",
  PAUSED:    "bg-yellow-100 text-yellow-700",
  COMPLETED: "bg-blue-100 text-blue-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default function CampaignsPage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["campaigns", statusFilter],
    queryFn: () =>
      api.get("/campaigns", { params: { status: statusFilter || undefined, limit: 50 } })
         .then((r) => r.data.data),
  });

  const campaigns = Array.isArray(data) ? data : [];

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/campaigns/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["campaigns"] }),
  });

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">แคมเปญ</h1>
          <p className="text-muted-foreground text-sm mt-1">จัดการแคมเปญการตลาดทั้งหมด</p>
        </div>
        <button
          onClick={() => { setSelected(null); setShowModal(true); }}
          className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition"
        >
          + สร้างแคมเปญ
        </button>
      </div>

      {/* Status Filter */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setStatusFilter("")}
          className={cn("px-3 py-1.5 rounded-xl text-sm font-medium transition", !statusFilter ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-muted/80")}
        >
          ทั้งหมด
        </button>
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={cn("px-3 py-1.5 rounded-xl text-sm font-medium transition", statusFilter === s ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-muted/80")}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Campaign Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-card rounded-2xl border border-border p-5 animate-pulse space-y-3">
              <div className="h-4 bg-muted rounded w-3/4" />
              <div className="h-3 bg-muted rounded w-1/2" />
              <div className="h-3 bg-muted rounded w-full" />
            </div>
          ))}
        </div>
      ) : campaigns.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <div className="text-5xl mb-4">📣</div>
          <p className="text-lg font-medium">ยังไม่มีแคมเปญ</p>
          <p className="text-sm mt-1">คลิก &quot;สร้างแคมเปญ&quot; เพื่อเริ่มต้น</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {campaigns.map((c) => (
            <CampaignCard
              key={c.id}
              campaign={c}
              onEdit={() => { setSelected(c); setShowModal(true); }}
              onDelete={() => { if (confirm("ลบแคมเปญนี้?")) deleteMutation.mutate(c.id); }}
            />
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <CampaignModal
          campaign={selected}
          onClose={() => setShowModal(false)}
          onSaved={() => { qc.invalidateQueries({ queryKey: ["campaigns"] }); setShowModal(false); }}
        />
      )}
    </div>
  );
}

function CampaignCard({ campaign, onEdit, onDelete }) {
  const budget = campaign.budget != null
    ? new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB", maximumFractionDigits: 0 }).format(campaign.budget)
    : "-";

  const channels = Array.isArray(campaign.channels) ? campaign.channels : [];

  return (
    <div className="bg-card rounded-2xl border border-border p-5 flex flex-col gap-3 hover:shadow-md transition">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-foreground text-sm leading-snug">{campaign.name}</h3>
        <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap flex-shrink-0", STATUS_COLORS[campaign.status] ?? "bg-slate-100 text-slate-600")}>
          {campaign.status}
        </span>
      </div>

      {campaign.type && (
        <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full self-start">{campaign.type}</span>
      )}

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="bg-muted rounded-xl p-2 text-center">
          <div className="font-semibold text-foreground">{budget}</div>
          <div className="text-muted-foreground">งบประมาณ</div>
        </div>
        <div className="bg-muted rounded-xl p-2 text-center">
          <div className="font-semibold text-foreground">{campaign._count?.contentPlans ?? 0}</div>
          <div className="text-muted-foreground">Content Plans</div>
        </div>
      </div>

      {channels.length > 0 && (
        <div className="flex gap-1 flex-wrap">
          {channels.map((ch) => (
            <span key={ch} className="text-[10px] px-1.5 py-0.5 bg-primary/10 text-primary rounded-full">{ch}</span>
          ))}
        </div>
      )}

      <div className="flex gap-1 text-[10px] text-muted-foreground">
        {campaign.startAt && <span>เริ่ม {formatDate(campaign.startAt)}</span>}
        {campaign.startAt && campaign.endAt && <span>–</span>}
        {campaign.endAt && <span>สิ้นสุด {formatDate(campaign.endAt)}</span>}
      </div>

      <div className="flex gap-2 pt-1 border-t border-border mt-auto">
        <button onClick={onEdit} className="flex-1 text-xs py-1.5 rounded-lg border border-border hover:bg-muted transition">แก้ไข</button>
        <button onClick={onDelete} className="flex-1 text-xs py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition">ลบ</button>
      </div>
    </div>
  );
}

function CampaignModal({ campaign, onClose, onSaved }) {
  const isEdit = !!campaign;
  const [form, setForm] = useState({
    name: campaign?.name ?? "",
    type: campaign?.type ?? "",
    status: campaign?.status ?? "DRAFT",
    budget: campaign?.budget ?? "",
    startAt: campaign?.startAt ? campaign.startAt.slice(0, 10) : "",
    endAt: campaign?.endAt ? campaign.endAt.slice(0, 10) : "",
    channels: Array.isArray(campaign?.channels) ? campaign.channels.join(", ") : "",
  });

  const mutation = useMutation({
    mutationFn: (body) =>
      isEdit ? api.patch(`/campaigns/${campaign.id}`, body) : api.post("/campaigns", body),
    onSuccess: onSaved,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const body = {
      ...form,
      budget: form.budget ? Number(form.budget) : null,
      startAt: form.startAt ? new Date(form.startAt).toISOString() : null,
      endAt: form.endAt ? new Date(form.endAt).toISOString() : null,
      channels: form.channels ? form.channels.split(",").map((s) => s.trim()).filter(Boolean) : [],
    };
    mutation.mutate(body);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-card rounded-2xl border border-border w-full max-w-lg shadow-xl">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="font-semibold text-foreground">{isEdit ? "แก้ไขแคมเปญ" : "สร้างแคมเปญใหม่"}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xl">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground">ชื่อแคมเปญ *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full border border-border rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="ชื่อแคมเปญ"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">ประเภท</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="mt-1 w-full border border-border rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">เลือกประเภท</option>
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">สถานะ</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="mt-1 w-full border border-border rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground">งบประมาณ (บาท)</label>
            <input
              type="number"
              min="0"
              value={form.budget}
              onChange={(e) => setForm({ ...form, budget: e.target.value })}
              className="mt-1 w-full border border-border rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="0"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">วันเริ่มต้น</label>
              <input
                type="date"
                value={form.startAt}
                onChange={(e) => setForm({ ...form, startAt: e.target.value })}
                className="mt-1 w-full border border-border rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">วันสิ้นสุด</label>
              <input
                type="date"
                value={form.endAt}
                onChange={(e) => setForm({ ...form, endAt: e.target.value })}
                className="mt-1 w-full border border-border rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground">ช่องทาง (คั่นด้วยจุลภาค)</label>
            <input
              value={form.channels}
              onChange={(e) => setForm({ ...form, channels: e.target.value })}
              className="mt-1 w-full border border-border rounded-xl px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="FACEBOOK, INSTAGRAM, LINE_OA"
            />
          </div>

          {mutation.isError && (
            <p className="text-red-500 text-xs">{mutation.error?.response?.data?.error?.message || "เกิดข้อผิดพลาด"}</p>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-border text-sm hover:bg-muted transition">
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition disabled:opacity-50"
            >
              {mutation.isPending ? "กำลังบันทึก..." : isEdit ? "บันทึก" : "สร้างแคมเปญ"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
