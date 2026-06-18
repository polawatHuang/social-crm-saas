"use client";
import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../../lib/api";
import useAuthStore from "../../../store/authStore";
import { cn } from "../../../lib/utils";

const TABS = ["Workspace", "บัญชีผู้ใช้", "Social Channels", "การแจ้งเตือน", "ความปลอดภัย", "AI API Keys", "แผนบริการ"];

const PLATFORMS = [
  { value: "FACEBOOK_PAGE", label: "Facebook Page", icon: "📘" },
  { value: "INSTAGRAM", label: "Instagram", icon: "📷" },
  { value: "TIKTOK", label: "TikTok", icon: "🎵" },
  { value: "LINE_OA", label: "LINE OA", icon: "💚" },
  { value: "SHOPEE", label: "Shopee", icon: "🛒" },
  { value: "LAZADA", label: "Lazada", icon: "🏪" },
];

const PLAN_FEATURES = {
  FREE: ["1 Workspace", "2 Users", "1,000 Messages/เดือน", "Basic Analytics", "1 Social Channel"],
  STARTER: ["3 Workspaces", "5 Users", "10,000 Messages/เดือน", "Advanced Analytics", "3 Social Channels", "AI Assistant (50 calls)"],
  PROFESSIONAL: ["Unlimited Workspaces", "20 Users", "Unlimited Messages", "Full Analytics", "10 Social Channels", "AI Assistant (500 calls)", "Automation Workflow"],
  ENTERPRISE: ["Unlimited Everything", "Custom Users", "Priority Support", "Custom Integrations", "White Label", "Dedicated Server"],
};

export default function SettingsPage() {
  const { user, workspace, updateUser } = useAuthStore();
  const qc = useQueryClient();
  const [tab, setTab] = useState("Workspace");
  const [wsForm, setWsForm] = useState({ name: workspace?.name || "", timezone: "Asia/Bangkok" });
  const [profileForm, setProfileForm] = useState({ name: user?.name || "", email: user?.email || "" });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [channelForm, setChannelForm] = useState({ platform: "FACEBOOK_PAGE", name: "", accessToken: "", externalId: "" });
  const [showChannelForm, setShowChannelForm] = useState(false);
  const avatarInputRef = useRef(null);

  const { data: channelsData } = useQuery({
    queryKey: ["channels"],
    queryFn: () => api.get("/channels").then((r) => r.data.data),
    enabled: tab === "Social Channels",
  });

  const { data: subsData } = useQuery({
    queryKey: ["subscription"],
    queryFn: () => api.get("/subscription").then((r) => r.data.data),
    enabled: tab === "แผนบริการ",
  });

  const { data: settingsData } = useQuery({
    queryKey: ["settings"],
    queryFn: () => api.get("/settings").then((r) => r.data.data),
    enabled: tab === "AI API Keys",
  });

  const [apiKeyForm, setApiKeyForm] = useState({ minimax_api_key: "", minimax_group_id: "" });
  const [apiKeyVisible, setApiKeyVisible] = useState(false);
  const [apiKeySaved, setApiKeySaved] = useState(false);

  const saveSettingsMutation = useMutation({
    mutationFn: (d) => api.put("/settings", d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settings"] });
      setApiKeySaved(true);
      setTimeout(() => setApiKeySaved(false), 3000);
    },
  });

  useEffect(() => {
    if (settingsData) {
      setApiKeyForm({
        minimax_api_key: settingsData.minimax_api_key || "",
        minimax_group_id: settingsData.minimax_group_id || "",
      });
    }
  }, [settingsData]);

  const updateWsMutation = useMutation({
    mutationFn: (d) => api.patch(`/workspaces/${workspace?.id}`, d),
    onSuccess: () => qc.invalidateQueries(["workspace"]),
  });

  const updateProfileMutation = useMutation({
    mutationFn: (d) => api.patch("/auth/profile", d),
    onSuccess: (res) => { updateUser(res.data.data); alert("อัปเดตโปรไฟล์สำเร็จ"); },
  });

  const createChannelMutation = useMutation({
    mutationFn: (d) => api.post("/channels", d),
    onSuccess: () => { qc.invalidateQueries(["channels"]); setShowChannelForm(false); },
  });

  const deleteChannelMutation = useMutation({
    mutationFn: (id) => api.delete(`/channels/${id}`),
    onSuccess: () => qc.invalidateQueries(["channels"]),
  });

  const avatarMutation = useMutation({
    mutationFn: (file) => {
      const fd = new FormData();
      fd.append("avatar", file);
      return api.post("/auth/avatar", fd);
    },
    onSuccess: (res) => updateUser({ avatarUrl: res.data.data.avatarUrl }),
  });

  const channels = channelsData || [];
  const subscription = subsData;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">ตั้งค่า</h1>
        <p className="text-muted-foreground text-sm mt-1">จัดการ Workspace, บัญชี และการตั้งค่าต่างๆ</p>
      </div>

      <div className="flex gap-6">
        {/* Sidebar */}
        <div className="w-48 flex-shrink-0">
          <nav className="space-y-1">
            {TABS.map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={cn("w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition",
                  tab === t ? "bg-primary text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                {t}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {tab === "Workspace" && (
            <Section title="ตั้งค่า Workspace">
              <div className="space-y-4">
                <Field label="ชื่อ Workspace">
                  <input value={wsForm.name} onChange={(e) => setWsForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                </Field>
                <Field label="Timezone">
                  <select value={wsForm.timezone} onChange={(e) => setWsForm((f) => ({ ...f, timezone: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none">
                    <option value="Asia/Bangkok">Asia/Bangkok (UTC+7)</option>
                    <option value="Asia/Singapore">Asia/Singapore (UTC+8)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </Field>
                <Field label="Workspace Slug">
                  <input value={workspace?.slug || ""} readOnly className="w-full px-3 py-2 rounded-xl border border-input bg-muted text-sm text-muted-foreground" />
                </Field>
                <button onClick={() => updateWsMutation.mutate(wsForm)} disabled={updateWsMutation.isPending}
                  className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium disabled:opacity-40">
                  {updateWsMutation.isPending ? "กำลังบันทึก..." : "บันทึก"}
                </button>
              </div>
            </Section>
          )}

          {tab === "บัญชีผู้ใช้" && (
            <Section title="ข้อมูลส่วนตัว">
              <div className="flex items-center gap-4 mb-6">
                <div className="relative">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary font-bold text-xl overflow-hidden">
                    {user?.avatarUrl ? <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" /> : (user?.name?.[0] || "U")}
                  </div>
                  <input ref={avatarInputRef} type="file" accept="image/*" className="hidden"
                    onChange={(e) => { const f = e.target.files[0]; if (f) avatarMutation.mutate(f); }} />
                </div>
                <button onClick={() => avatarInputRef.current?.click()} disabled={avatarMutation.isPending}
                  className="px-3 py-1.5 rounded-xl border border-border text-sm text-muted-foreground hover:bg-muted transition">
                  {avatarMutation.isPending ? "กำลังอัปโหลด..." : "เปลี่ยนรูป"}
                </button>
              </div>
              <div className="space-y-4">
                <Field label="ชื่อ">
                  <input value={profileForm.name} onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                </Field>
                <Field label="อีเมล">
                  <input type="email" value={profileForm.email} onChange={(e) => setProfileForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                </Field>
                <button onClick={() => updateProfileMutation.mutate(profileForm)} disabled={updateProfileMutation.isPending}
                  className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium disabled:opacity-40">
                  {updateProfileMutation.isPending ? "กำลังบันทึก..." : "บันทึกโปรไฟล์"}
                </button>
              </div>
            </Section>
          )}

          {tab === "Social Channels" && (
            <Section title="Social Channels">
              <div className="flex justify-end mb-4">
                <button onClick={() => setShowChannelForm(!showChannelForm)}
                  className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition">
                  + เชื่อมต่อ Channel
                </button>
              </div>

              {showChannelForm && (
                <div className="bg-muted/30 rounded-2xl border border-border p-4 mb-4">
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">Platform</label>
                      <select value={channelForm.platform} onChange={(e) => setChannelForm((f) => ({ ...f, platform: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none">
                        {PLATFORMS.map((p) => <option key={p.value} value={p.value}>{p.icon} {p.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">ชื่อ Page/Channel</label>
                      <input value={channelForm.name} onChange={(e) => setChannelForm((f) => ({ ...f, name: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                        placeholder="ชื่อ Page..." />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">Access Token</label>
                      <input value={channelForm.accessToken} onChange={(e) => setChannelForm((f) => ({ ...f, accessToken: e.target.value }))}
                        type="password" className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                        placeholder="API Token..." />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setShowChannelForm(false)} className="flex-1 py-2 rounded-xl border border-border text-sm text-muted-foreground">ยกเลิก</button>
                      <button onClick={() => createChannelMutation.mutate(channelForm)}
                        disabled={!channelForm.name || createChannelMutation.isPending}
                        className="flex-1 py-2 rounded-xl bg-primary text-white text-sm font-medium disabled:opacity-40">
                        {createChannelMutation.isPending ? "กำลังเชื่อมต่อ..." : "เชื่อมต่อ"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                {channels.map((ch) => {
                  const platform = PLATFORMS.find((p) => p.value === ch.platform);
                  return (
                    <div key={ch.id} className="flex items-center gap-4 p-4 bg-white dark:bg-slate-800 rounded-2xl border border-border">
                      <span className="text-2xl">{platform?.icon || "📡"}</span>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-foreground">{ch.name}</div>
                        <div className="text-xs text-muted-foreground">{platform?.label}</div>
                      </div>
                      <div className={cn("text-xs px-2 py-1 rounded-full font-medium", ch.isActive ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700")}>
                        {ch.isActive ? "เชื่อมต่อแล้ว" : "ไม่ได้เชื่อมต่อ"}
                      </div>
                      <button onClick={() => { if (confirm("ยกเลิกการเชื่อมต่อ?")) deleteChannelMutation.mutate(ch.id); }}
                        className="text-xs text-red-600 hover:text-red-800 transition">ลบ</button>
                    </div>
                  );
                })}
                {channels.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground text-sm">
                    ยังไม่มี Social Channel ที่เชื่อมต่อ
                  </div>
                )}
              </div>
            </Section>
          )}

          {tab === "การแจ้งเตือน" && (
            <Section title="การตั้งค่าการแจ้งเตือน">
              <div className="space-y-4">
                {[
                  { key: "new_message", label: "ข้อความใหม่", desc: "แจ้งเตือนเมื่อมีข้อความใหม่" },
                  { key: "new_lead", label: "Lead ใหม่", desc: "แจ้งเตือนเมื่อมี Lead ใหม่เข้ามา" },
                  { key: "content_review", label: "คอนเทนต์รอ Review", desc: "แจ้งเตือนเมื่อมีคอนเทนต์ส่งมา Review" },
                  { key: "order_placed", label: "ออเดอร์ใหม่", desc: "แจ้งเตือนเมื่อมีออเดอร์ใหม่" },
                  { key: "mention", label: "มีคนกล่าวถึง", desc: "แจ้งเตือนเมื่อมีคนกล่าวถึงคุณ" },
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                    <div>
                      <div className="text-sm font-medium text-foreground">{item.label}</div>
                      <div className="text-xs text-muted-foreground">{item.desc}</div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked className="sr-only peer" />
                      <div className="w-11 h-6 bg-muted rounded-full peer-checked:bg-primary transition-colors" />
                      <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-5" />
                    </label>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {tab === "ความปลอดภัย" && (
            <Section title="เปลี่ยนรหัสผ่าน">
              <div className="space-y-4">
                <Field label="รหัสผ่านปัจจุบัน">
                  <input type="password" value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm((f) => ({ ...f, currentPassword: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    placeholder="••••••••" />
                </Field>
                <Field label="รหัสผ่านใหม่">
                  <input type="password" value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm((f) => ({ ...f, newPassword: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    placeholder="••••••••" />
                </Field>
                <Field label="ยืนยันรหัสผ่านใหม่">
                  <input type="password" value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    placeholder="••••••••" />
                </Field>
                <div className="bg-muted/50 rounded-xl p-3 text-xs text-muted-foreground space-y-1">
                  <p>✓ ต้องมีความยาวอย่างน้อย 8 ตัวอักษร</p>
                  <p>✓ ต้องมีตัวพิมพ์ใหญ่อย่างน้อย 1 ตัว</p>
                  <p>✓ ต้องมีตัวเลขอย่างน้อย 1 ตัว</p>
                </div>
                <button className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition">
                  เปลี่ยนรหัสผ่าน
                </button>
              </div>
            </Section>
          )}

          {tab === "AI API Keys" && (
            <Section title="AI API Keys">
              <div className="space-y-6">
                {/* Info banner */}
                <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex gap-3">
                  <span className="text-2xl flex-shrink-0">🤖</span>
                  <div className="text-sm text-blue-800">
                    <p className="font-semibold mb-1">MiniMax AI Configuration</p>
                    <p className="text-blue-700 text-xs leading-relaxed">
                      ใส่ API Key จาก <span className="font-mono bg-blue-100 px-1 rounded">platform.minimaxi.com</span> เพื่อเปิดใช้งานฟีเจอร์ AI ทั้งหมด ได้แก่ AI Reply, Caption Generator, Lead Scoring, Report Generator และอื่นๆ
                    </p>
                  </div>
                </div>

                {/* MiniMax API Key */}
                <Field label="MiniMax API Key">
                  <div className="relative">
                    <input
                      type={apiKeyVisible ? "text" : "password"}
                      value={apiKeyForm.minimax_api_key}
                      onChange={(e) => setApiKeyForm((f) => ({ ...f, minimax_api_key: e.target.value }))}
                      className="w-full px-3 py-2.5 pr-20 rounded-xl border border-input bg-background text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/30"
                      placeholder="eyJ0eXAiOiJKV1Qi..."
                    />
                    <button
                      type="button"
                      onClick={() => setApiKeyVisible((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground transition px-2 py-0.5 rounded-lg bg-muted"
                    >
                      {apiKeyVisible ? "ซ่อน" : "แสดง"}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5">
                    ดู API Key ได้ที่ Settings → API Keys ใน MiniMax Platform
                  </p>
                </Field>

                {/* MiniMax Group ID */}
                <Field label="MiniMax Group ID">
                  <input
                    type="text"
                    value={apiKeyForm.minimax_group_id}
                    onChange={(e) => setApiKeyForm((f) => ({ ...f, minimax_group_id: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-input bg-background text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/30"
                    placeholder="1234567890"
                  />
                  <p className="text-xs text-muted-foreground mt-1.5">
                    Group ID จากหน้า Account Settings ของ MiniMax
                  </p>
                </Field>

                {/* Status indicator */}
                {(apiKeyForm.minimax_api_key || settingsData?.minimax_api_key) && (
                  <div className={cn("flex items-center gap-2 text-sm rounded-xl px-3 py-2.5", settingsData?.minimax_api_key ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-yellow-50 text-yellow-700 border border-yellow-200")}>
                    <span>{settingsData?.minimax_api_key ? "✅" : "⚠️"}</span>
                    <span>{settingsData?.minimax_api_key ? "API Key บันทึกแล้ว — AI พร้อมใช้งาน" : "API Key ยังไม่ได้บันทึก"}</span>
                  </div>
                )}

                {saveSettingsMutation.isError && (
                  <p className="text-red-500 text-xs">{saveSettingsMutation.error?.response?.data?.error?.message || "เกิดข้อผิดพลาด"}</p>
                )}

                <div className="flex items-center gap-3 pt-2">
                  <button
                    onClick={() => saveSettingsMutation.mutate(apiKeyForm)}
                    disabled={saveSettingsMutation.isPending || !apiKeyForm.minimax_api_key}
                    className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition disabled:opacity-40"
                  >
                    {saveSettingsMutation.isPending ? "กำลังบันทึก..." : "บันทึก API Keys"}
                  </button>
                  {apiKeySaved && (
                    <span className="text-sm text-emerald-600 font-medium">✓ บันทึกสำเร็จ</span>
                  )}
                </div>

                {/* Quick links */}
                <div className="border-t border-border pt-4">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">ลิงก์ที่เกี่ยวข้อง</p>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span>📖</span>
                      <span>MiniMax API Documentation — platform.minimaxi.com/document/guides</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span>🔑</span>
                      <span>สร้าง API Key — platform.minimaxi.com → Settings → API Key</span>
                    </div>
                  </div>
                </div>
              </div>
            </Section>
          )}

          {tab === "แผนบริการ" && (
            <Section title="แผนบริการปัจจุบัน">
              <div className="mb-6 p-4 bg-linear-to-r from-primary/10 to-secondary/10 rounded-2xl border border-primary/20">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-lg font-bold text-foreground">{subscription?.plan || "FREE"}</div>
                    <div className="text-sm text-muted-foreground">
                      {subscription?.status === "ACTIVE" ? "✅ ใช้งานอยู่" : "ไม่ได้ใช้งาน"}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">Seats</div>
                    <div className="text-lg font-bold text-foreground">{subscription?.seats || 1}</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {Object.entries(PLAN_FEATURES).map(([plan, features]) => {
                  const isCurrent = subscription?.plan === plan;
                  return (
                    <div key={plan} className={cn("rounded-2xl border p-4 transition", isCurrent ? "border-primary bg-primary/3" : "border-border hover:border-primary/30")}>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-semibold text-foreground">{plan}</h3>
                        {isCurrent && <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">ปัจจุบัน</span>}
                      </div>
                      <ul className="space-y-1.5">
                        {features.map((f, i) => (
                          <li key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span className="text-emerald-500">✓</span> {f}
                          </li>
                        ))}
                      </ul>
                      {!isCurrent && (
                        <button className="w-full mt-4 py-2 rounded-xl border border-primary text-primary text-sm font-medium hover:bg-primary hover:text-white transition">
                          อัปเกรด
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-6">
      <h2 className="text-lg font-semibold text-foreground mb-6">{title}</h2>
      {children}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 block">{label}</label>
      {children}
    </div>
  );
}
