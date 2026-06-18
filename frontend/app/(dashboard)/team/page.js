"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../../lib/api";
import { formatDate, generateAvatar, cn } from "../../../lib/utils";

const ROLES = ["OWNER", "MANAGER", "MARKETING", "SALES", "AGENT", "CONTENT_CREATOR", "VIEWER"];

const ROLE_COLORS = {
  OWNER: "bg-violet-100 text-violet-700 dark:bg-violet-900/30",
  MANAGER: "bg-blue-100 text-blue-700 dark:bg-blue-900/30",
  MARKETING: "bg-pink-100 text-pink-700 dark:bg-pink-900/30",
  SALES: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30",
  AGENT: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30",
  CONTENT_CREATOR: "bg-orange-100 text-orange-700 dark:bg-orange-900/30",
  VIEWER: "bg-gray-100 text-gray-700 dark:bg-gray-900/30",
};

export default function TeamPage() {
  const qc = useQueryClient();
  const [showInvite, setShowInvite] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: "", name: "", role: "AGENT" });

  const { data, isLoading } = useQuery({
    queryKey: ["team-members"],
    queryFn: () => api.get("/team/members").then((r) => r.data.data),
  });

  const inviteMutation = useMutation({
    mutationFn: (d) => api.post("/team/invite", d),
    onSuccess: () => {
      qc.invalidateQueries(["team-members"]);
      setShowInvite(false);
      setInviteForm({ email: "", name: "", role: "AGENT" });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ memberId, role }) => api.patch(`/team/members/${memberId}`, { role }),
    onSuccess: () => qc.invalidateQueries(["team-members"]),
  });

  const removeMutation = useMutation({
    mutationFn: (memberId) => api.delete(`/team/members/${memberId}`),
    onSuccess: () => qc.invalidateQueries(["team-members"]),
  });

  const members = data || [];

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Team Management</h1>
          <p className="text-muted-foreground text-sm mt-1">จัดการทีมงานและสิทธิ์การใช้งาน</p>
        </div>
        <button onClick={() => setShowInvite(true)} className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition">
          + เชิญสมาชิก
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {ROLES.slice(0, 4).map((role) => (
          <div key={role} className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-4 text-center">
            <div className="text-2xl font-bold text-foreground">{members.filter((m) => m.role === role).length}</div>
            <div className={cn("text-xs px-2 py-0.5 rounded-full font-medium inline-block mt-1", ROLE_COLORS[role])}>{role}</div>
          </div>
        ))}
      </div>

      {/* Members Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse flex items-center gap-4">
                <div className="w-10 h-10 bg-muted rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-48" />
                  <div className="h-3 bg-muted rounded w-32" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <table className="w-full">
            <thead className="border-b border-border bg-muted/30">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">สมาชิก</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">อีเมล</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Role</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">เข้าร่วม</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">สถานะ</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {members.map((member) => (
                <tr key={member.id} className="hover:bg-muted/30 transition">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xs">
                        {generateAvatar(member.user?.name)}
                      </div>
                      <span className="text-sm font-medium text-foreground">{member.user?.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{member.user?.email}</td>
                  <td className="px-4 py-3">
                    <select
                      value={member.role}
                      onChange={(e) => updateRoleMutation.mutate({ memberId: member.id, role: e.target.value })}
                      className={cn("text-xs px-2 py-1 rounded-lg font-medium border-0 focus:outline-none cursor-pointer", ROLE_COLORS[member.role])}
                    >
                      {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(member.createdAt)}</td>
                  <td className="px-4 py-3">
                    <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", member.isActive ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700")}>
                      {member.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {member.role !== "OWNER" && (
                      <button
                        onClick={() => { if (confirm("ลบสมาชิกออกจาก workspace?")) removeMutation.mutate(member.id); }}
                        className="text-xs px-2 py-1 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition"
                      >
                        ลบ
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {members.length === 0 && !isLoading && (
          <div className="text-center py-12 text-muted-foreground">
            <div className="text-4xl mb-2">👥</div>
            <p>ยังไม่มีสมาชิก</p>
          </div>
        )}
      </div>

      {/* Invite Modal */}
      {showInvite && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-foreground">เชิญสมาชิกใหม่</h2>
              <button onClick={() => setShowInvite(false)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">ชื่อ</label>
                <input value={inviteForm.name} onChange={(e) => setInviteForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="ชื่อ-นามสกุล" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">อีเมล</label>
                <input type="email" value={inviteForm.email} onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="email@example.com" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Role</label>
                <select value={inviteForm.role} onChange={(e) => setInviteForm((f) => ({ ...f, role: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none">
                  {ROLES.filter((r) => r !== "OWNER").map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button onClick={() => setShowInvite(false)} className="flex-1 py-2 rounded-xl border border-border text-sm text-muted-foreground">ยกเลิก</button>
              <button onClick={() => inviteMutation.mutate(inviteForm)}
                disabled={!inviteForm.email || !inviteForm.name || inviteMutation.isPending}
                className="flex-1 py-2 rounded-xl bg-primary text-white text-sm font-medium disabled:opacity-40">
                {inviteMutation.isPending ? "กำลังส่ง..." : "เชิญ"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
