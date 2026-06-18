"use client";
import { useState, useRef, useCallback, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../../lib/api";
import { formatDate, getStatusColor, cn } from "../../../lib/utils";
import useAuthStore from "../../../store/authStore";

const FB_GROUPS_KEY = (wsId) => `fb_group_defaults_${wsId}`;

const STATUSES = ["IDEA", "DRAFT", "REVIEW", "APPROVED", "SCHEDULED", "PUBLISHED", "CANCELLED"];
const PLATFORMS = ["FACEBOOK_PAGE", "INSTAGRAM", "TIKTOK", "LINE_OA"];
const VIEWS = ["kanban", "list"];

const PLATFORM_LABELS = {
  FACEBOOK_PAGE: "Facebook",
  INSTAGRAM: "Instagram",
  TIKTOK: "TikTok",
  LINE_OA: "LINE OA",
};

const ACCEPTED_IMAGES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const ACCEPTED_VIDEOS = ["video/mp4", "video/quicktime"];

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ContentPage() {
  const qc = useQueryClient();
  const { workspace } = useAuthStore();
  const [view, setView] = useState("kanban");
  const [showForm, setShowForm] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    title: "", contentType: "POST", platform: "FACEBOOK_PAGE",
    caption: "", hashtags: "", scheduledAt: "",
  });

  // Media state
  const [mediaFiles, setMediaFiles] = useState([]);
  const [mediaType, setMediaType] = useState(null); // "images" | "video"

  // Facebook groups state
  const [postToFbGroups, setPostToFbGroups] = useState(false);
  const [selectedGroupIds, setSelectedGroupIds] = useState([]);
  const [groupDropdownOpen, setGroupDropdownOpen] = useState(false);
  const [savedDefaultCount, setSavedDefaultCount] = useState(0);

  // Load saved FB group defaults when modal opens
  useEffect(() => {
    if (!showForm || !workspace?.id) return;
    try {
      const saved = JSON.parse(localStorage.getItem(FB_GROUPS_KEY(workspace.id)) || "[]");
      setSavedDefaultCount(saved.length);
      if (saved.length > 0) {
        setSelectedGroupIds(saved);
        setPostToFbGroups(true);
      }
    } catch {}
  }, [showForm, workspace?.id]);

  const { data } = useQuery({
    queryKey: ["content"],
    queryFn: () => api.get("/content-plans").then((r) => r.data.data),
  });

  const { data: fbGroupChannels = [] } = useQuery({
    queryKey: ["channels", "FACEBOOK_GROUP"],
    queryFn: () =>
      api.get("/channels", { params: { platform: "FACEBOOK_GROUP" } })
        .then((r) => r.data.data ?? []),
    enabled: showForm && form.platform === "FACEBOOK_PAGE",
  });

  const plans = data || [];

  const createMutation = useMutation({
    mutationFn: (d) => api.post("/content-plans", d),
    onSuccess: () => { qc.invalidateQueries(["content"]); closeForm(); },
  });

  const submitMutation = useMutation({
    mutationFn: (id) => api.post(`/content-plans/${id}/submit`),
    onSuccess: () => qc.invalidateQueries(["content"]),
  });

  const approveMutation = useMutation({
    mutationFn: (id) => api.post(`/content-plans/${id}/approve`),
    onSuccess: () => qc.invalidateQueries(["content"]),
  });

  const closeForm = () => {
    setShowForm(false);
    setForm({ title: "", contentType: "POST", platform: "FACEBOOK_PAGE", caption: "", hashtags: "", scheduledAt: "" });
    setMediaFiles([]);
    setMediaType(null);
    setPostToFbGroups(false);
    setSelectedGroupIds([]);
    setGroupDropdownOpen(false);
    setSavedDefaultCount(0);
  };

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

  // File handling
  const processFiles = useCallback((files) => {
    const arr = Array.from(files);
    if (!arr.length) return;
    const hasVideo = arr.some((f) => ACCEPTED_VIDEOS.includes(f.type));
    const allImages = arr.every((f) => ACCEPTED_IMAGES.includes(f.type));
    if (hasVideo) {
      setMediaFiles([arr[0]]);
      setMediaType("video");
    } else if (allImages) {
      setMediaFiles((prev) => {
        const combined = [...prev.filter((f) => ACCEPTED_IMAGES.includes(f.type)), ...arr];
        return combined.slice(0, 10);
      });
      setMediaType("images");
    }
  }, []);

  const handleFileChange = (e) => {
    processFiles(e.target.files);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    processFiles(e.dataTransfer.files);
  };

  const removeMedia = (idx) => {
    setMediaFiles((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (next.length === 0) setMediaType(null);
      return next;
    });
  };

  const toggleGroup = (id) => {
    setSelectedGroupIds((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const handleCreate = async () => {
    let fileUrls = [];
    if (mediaFiles.length > 0) {
      setUploadingMedia(true);
      try {
        const formData = new FormData();
        mediaFiles.forEach((f) => formData.append("files", f));
        const res = await api.post("/files/upload-multiple", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        fileUrls = (res.data.data || []).map((f) => f.url);
      } catch (err) {
        console.error("Upload failed", err);
      } finally {
        setUploadingMedia(false);
      }
    }

    // Persist FB group selection as default for next time
    if (workspace?.id) {
      try {
        if (postToFbGroups && selectedGroupIds.length > 0) {
          localStorage.setItem(FB_GROUPS_KEY(workspace.id), JSON.stringify(selectedGroupIds));
          setSavedDefaultCount(selectedGroupIds.length);
        } else {
          localStorage.removeItem(FB_GROUPS_KEY(workspace.id));
          setSavedDefaultCount(0);
        }
      } catch {}
    }

    const mediaPayload =
      fileUrls.length > 0 || (postToFbGroups && selectedGroupIds.length > 0)
        ? {
            files: fileUrls,
            type: mediaType,
            ...(postToFbGroups && selectedGroupIds.length > 0
              ? { facebookGroupChannelIds: selectedGroupIds }
              : {}),
          }
        : undefined;

    createMutation.mutate({ ...form, ...(mediaPayload ? { mediaUrls: mediaPayload } : {}) });
  };

  const isBusy = uploadingMedia || createMutation.isPending;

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
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border w-full max-w-lg max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
              <h2 className="font-bold text-foreground">สร้างคอนเทนต์ใหม่</h2>
              <button onClick={closeForm} className="text-muted-foreground hover:text-foreground transition">✕</button>
            </div>

            {/* Modal Body — scrollable */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {/* Title */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">หัวข้อ *</label>
                <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="ชื่อคอนเทนต์..." />
              </div>

              {/* Platform + Type */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Platform</label>
                  <select value={form.platform}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, platform: e.target.value }));
                      if (e.target.value !== "FACEBOOK_PAGE") {
                        setPostToFbGroups(false);
                        setSelectedGroupIds([]);
                      }
                    }}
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

              {/* Facebook Group Section */}
              {form.platform === "FACEBOOK_PAGE" && (
                <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30 p-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm">📘</span>
                      <span className="text-sm font-medium text-foreground">โพสต์กลุ่ม Facebook ด้วยไหม?</span>
                      {savedDefaultCount > 0 && !postToFbGroups && (
                        <span className="text-[10px] bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 px-1.5 py-0.5 rounded-md">
                          💾 จำ {savedDefaultCount} กลุ่มไว้
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => { setPostToFbGroups((v) => !v); if (postToFbGroups) setSelectedGroupIds([]); }}
                      className={cn(
                        "relative w-10 h-5 rounded-full transition-colors duration-200 shrink-0",
                        postToFbGroups ? "bg-primary" : "bg-muted-foreground/30"
                      )}
                    >
                      <span className={cn(
                        "absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-200",
                        postToFbGroups ? "left-5" : "left-0.5"
                      )} />
                    </button>
                  </div>

                  {postToFbGroups && (
                    <div className="relative">
                      <label className="text-xs font-medium text-muted-foreground mb-1.5 block">เลือกกลุ่ม Facebook</label>
                      {fbGroupChannels.length === 0 ? (
                        <div className="text-xs text-muted-foreground bg-white dark:bg-slate-800 rounded-xl border border-border px-3 py-2.5">
                          ยังไม่มีกลุ่ม Facebook — เพิ่มได้ใน{" "}
                          <a href="/settings" className="text-primary underline">Settings → Social Channels</a>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setGroupDropdownOpen((v) => !v)}
                            className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-input bg-white dark:bg-slate-800 text-sm text-left focus:outline-none focus:ring-2 focus:ring-primary/30"
                          >
                            <span className={selectedGroupIds.length === 0 ? "text-muted-foreground" : "text-foreground"}>
                              {selectedGroupIds.length === 0 ? "เลือกกลุ่ม..." : `เลือกแล้ว ${selectedGroupIds.length} กลุ่ม`}
                            </span>
                            <span className="text-muted-foreground text-xs">{groupDropdownOpen ? "▲" : "▼"}</span>
                          </button>
                          {groupDropdownOpen && (
                            <div className="absolute z-10 mt-1 w-full bg-white dark:bg-slate-800 rounded-xl border border-border shadow-lg max-h-44 overflow-y-auto">
                              {fbGroupChannels.map((ch) => (
                                <label key={ch.id} className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={selectedGroupIds.includes(ch.id)}
                                    onChange={() => toggleGroup(ch.id)}
                                    className="rounded accent-primary"
                                  />
                                  <div className="min-w-0">
                                    <div className="text-sm font-medium text-foreground truncate">{ch.name}</div>
                                    {ch.externalId && <div className="text-xs text-muted-foreground">ID: {ch.externalId}</div>}
                                  </div>
                                </label>
                              ))}
                            </div>
                          )}
                          {selectedGroupIds.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {selectedGroupIds.map((id) => {
                                const ch = fbGroupChannels.find((c) => c.id === id);
                                return (
                                  <span key={id} className="flex items-center gap-1 text-xs bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-lg">
                                    {ch?.name ?? id}
                                    <button type="button" onClick={() => toggleGroup(id)} className="hover:text-red-500 transition ml-0.5">×</button>
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Caption */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-muted-foreground">Caption</label>
                  <button onClick={generateCaption} disabled={aiLoading || !form.title}
                    className="text-xs px-2 py-1 rounded-lg bg-linear-to-r from-primary to-secondary text-white disabled:opacity-50">
                    ✨ AI Generate
                  </button>
                </div>
                <textarea value={form.caption} onChange={(e) => setForm((f) => ({ ...f, caption: e.target.value }))}
                  rows={3} className="w-full resize-none px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="Caption สำหรับโพสต์..." />
              </div>

              {/* Hashtags */}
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

              {/* Media Upload Zone */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                  อัปโหลดสื่อ <span className="text-muted-foreground/60">(รูปหลายรูป หรือ วิดีโอ 1 คลิป)</span>
                </label>
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors",
                    dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/30"
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime"
                    multiple
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <div className="flex flex-col items-center gap-1.5">
                    <span className="text-2xl">{dragOver ? "📂" : "📤"}</span>
                    <p className="text-sm text-muted-foreground">
                      <span className="text-primary font-medium">คลิกเพื่อเลือกไฟล์</span> หรือลากวางที่นี่
                    </p>
                    <p className="text-xs text-muted-foreground/70">JPG, PNG, GIF, WEBP (สูงสุด 10 รูป) • MP4, MOV (1 คลิป) • สูงสุด 50MB</p>
                  </div>
                </div>

                {/* Preview — images */}
                {mediaType === "images" && mediaFiles.length > 0 && (
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {mediaFiles.map((file, idx) => (
                      <div key={idx} className="relative group aspect-square rounded-xl overflow-hidden bg-muted border border-border">
                        <img src={URL.createObjectURL(file)} alt={file.name} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); removeMedia(idx); }}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow"
                        >×</button>
                        {idx === 0 && <span className="absolute bottom-1 left-1 text-[9px] bg-black/50 text-white px-1 py-0.5 rounded">หลัก</span>}
                      </div>
                    ))}
                    {mediaFiles.length < 10 && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="aspect-square rounded-xl border-2 border-dashed border-border flex items-center justify-center text-muted-foreground hover:border-primary/50 transition"
                      ><span className="text-xl">+</span></button>
                    )}
                  </div>
                )}

                {/* Preview — video */}
                {mediaType === "video" && mediaFiles.length > 0 && (
                  <div className="mt-3 relative rounded-xl overflow-hidden bg-black border border-border">
                    <video src={URL.createObjectURL(mediaFiles[0])} controls className="w-full max-h-44 object-contain" />
                    <button
                      type="button"
                      onClick={() => { setMediaFiles([]); setMediaType(null); }}
                      className="absolute top-2 right-2 w-6 h-6 rounded-full bg-red-500 text-white text-xs flex items-center justify-center shadow"
                    >×</button>
                    <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs px-3 py-1.5 flex items-center justify-between">
                      <span className="truncate">{mediaFiles[0].name}</span>
                      <span className="shrink-0 ml-2">{formatBytes(mediaFiles[0].size)}</span>
                    </div>
                  </div>
                )}

                {mediaFiles.length > 0 && (
                  <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span>{mediaType === "images" ? `🖼️ ${mediaFiles.length} รูป` : "🎬 1 วิดีโอ"}</span>
                    <span>·</span>
                    <span>{formatBytes(mediaFiles.reduce((s, f) => s + f.size, 0))}</span>
                    <button type="button" onClick={() => { setMediaFiles([]); setMediaType(null); }} className="ml-auto text-red-500 hover:underline">ลบทั้งหมด</button>
                  </div>
                )}
              </div>

              {/* Scheduled At */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">วันที่กำหนด</label>
                <input type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-border flex gap-2 shrink-0">
              <button onClick={closeForm} className="flex-1 py-2 rounded-xl border border-border text-sm text-muted-foreground hover:bg-muted transition">ยกเลิก</button>
              <button
                onClick={handleCreate}
                disabled={!form.title || isBusy}
                className="flex-1 py-2 rounded-xl bg-primary text-white text-sm font-medium disabled:opacity-40 hover:bg-primary/90 transition flex items-center justify-center gap-2"
              >
                {uploadingMedia ? (
                  <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />กำลังอัปโหลด...</>
                ) : createMutation.isPending ? "กำลังสร้าง..." : "สร้าง"}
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
            <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">สื่อ</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Status</th>
            <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase">กำหนด</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {plans.map((plan) => {
            const media = plan.mediaUrls;
            const fileCount = media?.files?.length ?? 0;
            return (
              <tr key={plan.id} className="hover:bg-muted/30 transition">
                <td className="px-4 py-3 text-sm font-medium text-foreground">{plan.title}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{PLATFORM_LABELS[plan.platform] || plan.platform}</td>
                <td className="px-4 py-3 text-xs text-muted-foreground">
                  {fileCount > 0 ? (
                    <span className="flex items-center gap-1">
                      {media.type === "video" ? "🎬" : "🖼️"}
                      {media.type === "video" ? "วิดีโอ" : `${fileCount} รูป`}
                    </span>
                  ) : "-"}
                </td>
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
            );
          })}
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
  const media = plan.mediaUrls;
  const firstImg = media?.files?.[0];
  const fileCount = media?.files?.length ?? 0;
  const hasFbGroups = media?.facebookGroupChannelIds?.length > 0;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-border overflow-hidden">
      {/* Media thumbnail */}
      {firstImg && media.type === "images" && (
        <div className="relative h-28 bg-muted">
          <img src={firstImg} alt="" className="w-full h-full object-cover" />
          {fileCount > 1 && (
            <span className="absolute bottom-1.5 right-1.5 text-[10px] bg-black/60 text-white px-1.5 py-0.5 rounded-lg">
              +{fileCount - 1} รูป
            </span>
          )}
        </div>
      )}
      {media?.type === "video" && (
        <div className="h-28 bg-black flex items-center justify-center text-3xl">🎬</div>
      )}

      <div className="p-3">
        <div className="text-sm font-medium text-foreground mb-1 truncate">{plan.title}</div>
        <div className="flex items-center gap-1.5 mb-2 flex-wrap">
          <span className="text-xs text-muted-foreground">{PLATFORM_LABELS[plan.platform] || plan.platform}</span>
          {hasFbGroups && (
            <span className="text-[10px] bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded-md">
              📘 {media.facebookGroupChannelIds.length} กลุ่ม
            </span>
          )}
        </div>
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
    </div>
  );
}
