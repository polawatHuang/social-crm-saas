"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import api from "../../../../lib/api";
import { formatCurrency, formatDate, formatRelativeTime, getStatusColor, generateAvatar, getPlatformLabel, cn } from "../../../../lib/utils";

const TABS = ["โปรไฟล์", "Timeline", "การสนทนา", "ออเดอร์", "Notes"];

export default function CustomerProfilePage() {
  const { id } = useParams();
  const router = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState("โปรไฟล์");
  const [noteInput, setNoteInput] = useState("");

  const { data: customer, isLoading } = useQuery({
    queryKey: ["customer", id],
    queryFn: () => api.get(`/customers/${id}`).then((r) => r.data.data),
  });

  const { data: conversationsData } = useQuery({
    queryKey: ["customer-conversations", id],
    queryFn: () => api.get(`/customers/${id}/conversations`).then((r) => r.data.data),
    enabled: tab === "การสนทนา",
  });

  const { data: ordersData } = useQuery({
    queryKey: ["customer-orders", id],
    queryFn: () => api.get(`/customers/${id}/orders`).then((r) => r.data.data),
    enabled: tab === "ออเดอร์",
  });

  const addNoteMutation = useMutation({
    mutationFn: (content) => api.post(`/customers/${id}/notes`, { content }),
    onSuccess: () => {
      setNoteInput("");
      qc.invalidateQueries(["customer", id]);
    },
  });

  const scoreMutation = useMutation({
    mutationFn: () => api.post(`/leads/${customer?.lead?.id}/score`),
    onSuccess: () => qc.invalidateQueries(["customer", id]),
  });

  if (isLoading) return (
    <div className="p-6">
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-muted rounded w-64" />
        <div className="h-64 bg-muted rounded-2xl" />
      </div>
    </div>
  );

  if (!customer) return <div className="p-6 text-muted-foreground">ไม่พบลูกค้า</div>;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Back */}
      <button onClick={() => router.back()} className="text-sm text-muted-foreground hover:text-foreground mb-4 flex items-center gap-1">
        ← กลับ
      </button>

      {/* Profile Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-6 mb-6 flex items-start gap-6">
        <div className="w-20 h-20 rounded-2xl bg-linear-to-br from-primary/20 to-secondary/20 flex items-center justify-center text-primary font-bold text-2xl flex-shrink-0">
          {generateAvatar(customer.name)}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold text-foreground">{customer.name}</h1>
            {customer.lead && (
              <span className={cn("text-xs px-2 py-1 rounded-lg font-medium", getStatusColor(customer.lead.stage))}>
                {customer.lead.stage}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mt-1">
            {customer.phone && <span>📞 {customer.phone}</span>}
            {customer.email && <span>📧 {customer.email}</span>}
            {customer.address && <span>📍 {customer.address}</span>}
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {customer.tags?.map((t) => (
              <span key={t.tag} className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full">#{t.tag}</span>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 flex-shrink-0">
          <StatBox label="LTV" value={formatCurrency(customer.lifetimeValue)} />
          <StatBox label="ออเดอร์" value={customer._count?.orders || 0} />
          <StatBox label="AVG Order" value={formatCurrency(customer.avgOrderValue)} />
          <StatBox label="การสนทนา" value={customer._count?.conversations || 0} />
        </div>
      </div>

      {/* Lead Score */}
      {customer.lead && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-4 mb-6 flex items-center gap-4">
          <div className="flex-1">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium text-foreground">Lead Score</span>
              <span className="text-sm font-bold text-primary">{customer.lead.score}/100</span>
            </div>
            <div className="h-2.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-linear-to-r from-primary to-secondary rounded-full transition-all"
                style={{ width: `${customer.lead.score}%` }}
              />
            </div>
          </div>
          <button
            onClick={() => scoreMutation.mutate()}
            disabled={scoreMutation.isPending}
            className="flex-shrink-0 text-sm px-4 py-2 rounded-xl bg-linear-to-r from-primary to-secondary text-white hover:opacity-90 transition disabled:opacity-50"
          >
            {scoreMutation.isPending ? "กำลังคำนวณ..." : "✨ AI Score"}
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-muted rounded-xl p-1 w-fit">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn("px-4 py-2 rounded-lg text-sm font-medium transition", tab === t ? "bg-white dark:bg-slate-800 shadow text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "โปรไฟล์" && <ProfileTab customer={customer} qc={qc} id={id} />}
      {tab === "Timeline" && <TimelineTab customer={customer} />}
      {tab === "การสนทนา" && <ConversationsTab conversations={conversationsData} />}
      {tab === "ออเดอร์" && <OrdersTab orders={ordersData} />}
      {tab === "Notes" && (
        <NotesTab
          notes={customer.notes}
          input={noteInput}
          setInput={setNoteInput}
          onAdd={() => addNoteMutation.mutate(noteInput)}
          loading={addNoteMutation.isPending}
        />
      )}
    </div>
  );
}

function StatBox({ label, value }) {
  return (
    <div className="bg-muted rounded-xl p-3 text-center min-w-[100px]">
      <div className="text-lg font-bold text-foreground">{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
    </div>
  );
}

function ProfileTab({ customer, qc, id }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-6">
      <h3 className="font-semibold text-foreground mb-4">ข้อมูลลูกค้า</h3>
      <div className="grid grid-cols-2 gap-4">
        <Field label="ชื่อ" value={customer.name} />
        <Field label="โทรศัพท์" value={customer.phone} />
        <Field label="อีเมล" value={customer.email} />
        <Field label="ที่อยู่" value={customer.address} />
        <Field label="กิจกรรมล่าสุด" value={customer.lastActivityAt ? formatRelativeTime(customer.lastActivityAt) : "-"} />
        <Field label="สมัครเมื่อ" value={formatDate(customer.createdAt)} />
      </div>
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">{label}</div>
      <div className="text-sm text-foreground">{value || "-"}</div>
    </div>
  );
}

function TimelineTab({ customer }) {
  const events = [
    ...(customer.conversations || []).map((c) => ({ type: "conversation", at: c.createdAt, label: `เริ่มสนทนาทาง ${getPlatformLabel(c.channel?.platform)}`, status: c.status })),
    ...(customer.notes || []).map((n) => ({ type: "note", at: n.createdAt, label: `Note: ${n.content}`, author: n.author?.name })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at));

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-6">
      <h3 className="font-semibold text-foreground mb-4">Timeline</h3>
      {events.length === 0 ? (
        <p className="text-muted-foreground text-sm">ยังไม่มีกิจกรรม</p>
      ) : (
        <div className="space-y-4">
          {events.map((e, i) => (
            <div key={i} className="flex gap-4">
              <div className="flex flex-col items-center">
                <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-sm", e.type === "conversation" ? "bg-primary/10 text-primary" : "bg-yellow-100 text-yellow-700")}>
                  {e.type === "conversation" ? "💬" : "📝"}
                </div>
                {i < events.length - 1 && <div className="w-px flex-1 bg-border mt-2" />}
              </div>
              <div className="pb-4">
                <p className="text-sm text-foreground">{e.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {formatDate(e.at)} {e.author && `· ${e.author}`}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ConversationsTab({ conversations }) {
  if (!conversations) return <div className="text-muted-foreground text-sm p-4">กำลังโหลด...</div>;
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border overflow-hidden">
      {conversations.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">ยังไม่มีการสนทนา</div>
      ) : (
        <div className="divide-y divide-border">
          {conversations.map((c) => (
            <div key={c.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition">
              <div>
                <div className="text-sm font-medium text-foreground">{getPlatformLabel(c.channel?.platform)}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{formatDate(c.createdAt)}</div>
              </div>
              <span className={cn("text-xs px-2 py-1 rounded-lg font-medium", getStatusColor(c.status))}>
                {c.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function OrdersTab({ orders }) {
  if (!orders) return <div className="text-muted-foreground text-sm p-4">กำลังโหลด...</div>;
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border overflow-hidden">
      {orders.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">ยังไม่มีออเดอร์</div>
      ) : (
        <table className="w-full">
          <thead className="border-b border-border bg-muted/30">
            <tr>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Order ID</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Platform</th>
              <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">ยอด</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">สถานะ</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">วันที่</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-muted/30 transition">
                <td className="px-4 py-3 text-sm font-mono text-muted-foreground">{o.externalOrderId || o.id.slice(0, 8)}</td>
                <td className="px-4 py-3 text-sm">{o.platform}</td>
                <td className="px-4 py-3 text-sm text-right font-medium">{formatCurrency(o.totalAmount)}</td>
                <td className="px-4 py-3">
                  <span className={cn("text-xs px-2 py-1 rounded-lg font-medium", getStatusColor(o.status))}>{o.status}</span>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(o.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function NotesTab({ notes, input, setInput, onAdd, loading }) {
  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="เพิ่ม note ใหม่..."
          rows={3}
          className="w-full resize-none text-sm bg-transparent focus:outline-none text-foreground placeholder:text-muted-foreground"
        />
        <div className="flex justify-end mt-2">
          <button
            onClick={onAdd}
            disabled={!input.trim() || loading}
            className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium disabled:opacity-40 hover:bg-primary/90 transition"
          >
            {loading ? "กำลังบันทึก..." : "บันทึก"}
          </button>
        </div>
      </div>

      {notes?.map((n) => (
        <div key={n.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-4">
          <p className="text-sm text-foreground whitespace-pre-wrap">{n.content}</p>
          <p className="text-xs text-muted-foreground mt-2">
            {n.author?.name} · {formatDate(n.createdAt)}
          </p>
        </div>
      ))}
    </div>
  );
}
