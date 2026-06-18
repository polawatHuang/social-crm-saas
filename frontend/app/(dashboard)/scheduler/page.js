"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../../lib/api";
import { formatDate, getStatusColor, cn } from "../../../lib/utils";

const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

function getMonthDays(year, month) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return { firstDay, daysInMonth };
}

export default function SchedulerPage() {
  const qc = useQueryClient();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({ contentPlanId: "", channelId: "", scheduledAt: "" });

  const startDate = new Date(year, month, 1).toISOString();
  const endDate = new Date(year, month + 1, 0).toISOString();

  const { data: postsData } = useQuery({
    queryKey: ["scheduled-posts", year, month],
    queryFn: () => api.get("/scheduled-posts/calendar", { params: { from: startDate, to: endDate } }).then((r) => r.data.data),
  });

  const { data: contentData } = useQuery({
    queryKey: ["content-approved"],
    queryFn: () => api.get("/content-plans", { params: { status: "APPROVED" } }).then((r) => r.data.data),
    enabled: showScheduleModal,
  });

  const { data: channelsData } = useQuery({
    queryKey: ["channels"],
    queryFn: () => api.get("/channels").then((r) => r.data.data),
    enabled: showScheduleModal,
  });

  const scheduleMutation = useMutation({
    mutationFn: (d) => api.post("/scheduled-posts", d),
    onSuccess: () => {
      qc.invalidateQueries(["scheduled-posts"]);
      setShowScheduleModal(false);
      setScheduleForm({ contentPlanId: "", channelId: "", scheduledAt: "" });
    },
  });

  const posts = postsData || [];
  const { firstDay, daysInMonth } = getMonthDays(year, month);

  const getPostsForDay = (day) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return posts.filter((p) => p.scheduledAt?.startsWith(dateStr));
  };

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Post Scheduler</h1>
          <p className="text-muted-foreground text-sm mt-1">กำหนดตารางโพสต์</p>
        </div>
        <button onClick={() => setShowScheduleModal(true)} className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition">
          + กำหนดโพสต์
        </button>
      </div>

      {/* Calendar Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <button onClick={prevMonth} className="p-2 rounded-xl hover:bg-muted transition">←</button>
          <h2 className="font-semibold text-foreground">{MONTHS[month]} {year}</h2>
          <button onClick={nextMonth} className="p-2 rounded-xl hover:bg-muted transition">→</button>
        </div>

        {/* Day Labels */}
        <div className="grid grid-cols-7 border-b border-border">
          {["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"].map((d) => (
            <div key={d} className="py-2 text-center text-xs font-medium text-muted-foreground">{d}</div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7">
          {/* Empty cells before first day */}
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} className="min-h-24 border-r border-b border-border/50 bg-muted/10" />
          ))}

          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dayPosts = getPostsForDay(day);
            const isToday = now.getFullYear() === year && now.getMonth() === month && now.getDate() === day;
            return (
              <div key={day} className={cn("min-h-24 border-r border-b border-border/50 p-2", isToday && "bg-primary/5")}>
                <span className={cn("text-xs font-medium w-6 h-6 flex items-center justify-center rounded-full", isToday ? "bg-primary text-white" : "text-muted-foreground")}>
                  {day}
                </span>
                <div className="mt-1 space-y-1">
                  {dayPosts.slice(0, 3).map((post) => (
                    <div key={post.id} className={cn("text-xs px-1.5 py-0.5 rounded-md truncate font-medium", getStatusColor(post.status))}>
                      {post.contentPlan?.title || "โพสต์"}
                    </div>
                  ))}
                  {dayPosts.length > 3 && (
                    <div className="text-xs text-muted-foreground">+{dayPosts.length - 3} เพิ่มเติม</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Upcoming posts list */}
      <div className="mt-6 bg-white dark:bg-slate-900 rounded-2xl border border-border p-6">
        <h3 className="font-semibold text-foreground mb-4">โพสต์ที่กำลังจะถึง</h3>
        {posts.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-4">ยังไม่มีโพสต์ที่กำหนดไว้</p>
        ) : (
          <div className="space-y-3">
            {posts.filter((p) => new Date(p.scheduledAt) >= now).slice(0, 5).map((post) => (
              <div key={post.id} className="flex items-center gap-4 p-3 bg-muted/30 rounded-xl">
                <div className="flex-1">
                  <div className="text-sm font-medium text-foreground">{post.contentPlan?.title}</div>
                  <div className="text-xs text-muted-foreground">{post.channel?.name} · {formatDate(post.scheduledAt)}</div>
                </div>
                <span className={cn("text-xs px-2 py-1 rounded-lg font-medium", getStatusColor(post.status))}>{post.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Schedule Modal */}
      {showScheduleModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-foreground">กำหนดโพสต์</h2>
              <button onClick={() => setShowScheduleModal(false)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">คอนเทนต์ (ที่ Approved แล้ว)</label>
                <select value={scheduleForm.contentPlanId} onChange={(e) => setScheduleForm((f) => ({ ...f, contentPlanId: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none">
                  <option value="">เลือกคอนเทนต์...</option>
                  {contentData?.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Channel</label>
                <select value={scheduleForm.channelId} onChange={(e) => setScheduleForm((f) => ({ ...f, channelId: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none">
                  <option value="">เลือก Channel...</option>
                  {channelsData?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">วันและเวลาโพสต์</label>
                <input type="datetime-local" value={scheduleForm.scheduledAt} onChange={(e) => setScheduleForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none" />
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button onClick={() => setShowScheduleModal(false)} className="flex-1 py-2 rounded-xl border border-border text-sm text-muted-foreground">ยกเลิก</button>
              <button onClick={() => scheduleMutation.mutate(scheduleForm)}
                disabled={!scheduleForm.contentPlanId || !scheduleForm.channelId || !scheduleForm.scheduledAt || scheduleMutation.isPending}
                className="flex-1 py-2 rounded-xl bg-primary text-white text-sm font-medium disabled:opacity-40">
                {scheduleMutation.isPending ? "กำลังบันทึก..." : "กำหนด"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
