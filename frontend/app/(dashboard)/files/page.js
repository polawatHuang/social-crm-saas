"use client";
import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../../lib/api";
import { formatDate, cn } from "../../../lib/utils";

const VIEWS = ["grid", "list"];
const TYPE_ICONS = { image: "🖼️", video: "🎬", audio: "🎵", document: "📄", other: "📎" };

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function getFileType(mimeType = "") {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  if (mimeType.includes("pdf") || mimeType.includes("word") || mimeType.includes("sheet")) return "document";
  return "other";
}

export default function FilesPage() {
  const qc = useQueryClient();
  const [view, setView] = useState("grid");
  const [preview, setPreview] = useState(null);
  const fileInputRef = useRef(null);

  const { data, isLoading } = useQuery({
    queryKey: ["files"],
    queryFn: () => api.get("/files").then((r) => r.data.data),
  });

  const uploadMutation = useMutation({
    mutationFn: (file) => {
      const fd = new FormData();
      fd.append("file", file);
      return api.post("/files/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
    },
    onSuccess: () => qc.invalidateQueries(["files"]),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/files/${id}`),
    onSuccess: () => qc.invalidateQueries(["files"]),
  });

  const files = data || [];

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) uploadMutation.mutate(file);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) uploadMutation.mutate(file);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">File Manager</h1>
          <p className="text-muted-foreground text-sm mt-1">จัดการไฟล์ทั้งหมด ({files.length} ไฟล์)</p>
        </div>
        <div className="flex gap-2">
          <div className="flex bg-muted rounded-xl p-1">
            {VIEWS.map((v) => (
              <button key={v} onClick={() => setView(v)}
                className={cn("px-3 py-1.5 rounded-lg text-sm font-medium transition", view === v ? "bg-white dark:bg-slate-800 shadow text-foreground" : "text-muted-foreground")}>
                {v === "grid" ? "⊞ Grid" : "☰ List"}
              </button>
            ))}
          </div>
          <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileChange} />
          <button onClick={() => fileInputRef.current?.click()} disabled={uploadMutation.isPending}
            className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition disabled:opacity-60">
            {uploadMutation.isPending ? "กำลังอัปโหลด..." : "⬆️ อัปโหลด"}
          </button>
        </div>
      </div>

      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        className="border-2 border-dashed border-border rounded-2xl p-6 text-center mb-6 hover:border-primary/50 transition cursor-pointer"
        onClick={() => fileInputRef.current?.click()}
      >
        <div className="text-3xl mb-1">📁</div>
        <p className="text-sm text-muted-foreground">ลากไฟล์มาวางที่นี่หรือคลิกเพื่ออัปโหลด</p>
        <p className="text-xs text-muted-foreground mt-0.5">รองรับ รูปภาพ, วิดีโอ, เอกสาร ขนาดสูงสุด 50MB</p>
      </div>

      {isLoading ? (
        <div className={cn(view === "grid" ? "grid grid-cols-4 gap-4" : "space-y-2")}>
          {[...Array(8)].map((_, i) => <div key={i} className="animate-pulse h-32 bg-muted rounded-2xl" />)}
        </div>
      ) : files.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <div className="text-5xl mb-2">🗂️</div>
          <p>ยังไม่มีไฟล์</p>
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {files.map((f) => {
            const type = getFileType(f.mimeType);
            return (
              <div key={f.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-border overflow-hidden hover:shadow-md transition group">
                <div className="aspect-square bg-muted flex items-center justify-center relative cursor-pointer" onClick={() => setPreview(f)}>
                  {type === "image" ? (
                    <img src={f.url} alt={f.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-4xl">{TYPE_ICONS[type]}</span>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                    <span className="text-white text-xs">ดูตัวอย่าง</span>
                  </div>
                </div>
                <div className="p-2">
                  <p className="text-xs font-medium text-foreground truncate">{f.originalName}</p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-muted-foreground">{formatBytes(f.size)}</span>
                    <button onClick={() => { if (confirm("ลบไฟล์นี้?")) deleteMutation.mutate(f.id); }}
                      className="text-xs text-red-500 hover:text-red-700 opacity-0 group-hover:opacity-100 transition">
                      ลบ
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-border bg-muted/30">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">ไฟล์</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">ประเภท</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">ขนาด</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">วันที่</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {files.map((f) => {
                const type = getFileType(f.mimeType);
                return (
                  <tr key={f.id} className="hover:bg-muted/30 transition">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{TYPE_ICONS[type]}</span>
                        <span className="text-sm font-medium text-foreground">{f.originalName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{f.mimeType}</td>
                    <td className="px-4 py-3 text-sm text-right text-muted-foreground">{formatBytes(f.size)}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(f.createdAt)}</td>
                    <td className="px-4 py-3 flex gap-2">
                      <button onClick={() => setPreview(f)} className="text-xs px-2 py-1 rounded-lg bg-muted hover:bg-border transition">ดู</button>
                      <button onClick={() => { if (confirm("ลบไฟล์นี้?")) deleteMutation.mutate(f.id); }}
                        className="text-xs px-2 py-1 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition">ลบ</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Preview Modal */}
      {preview && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setPreview(null)}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl overflow-hidden max-w-3xl w-full max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-border">
              <span className="font-medium text-foreground text-sm">{preview.originalName}</span>
              <div className="flex gap-2">
                <a href={preview.url} download={preview.originalName} className="text-xs px-3 py-1.5 rounded-xl bg-muted text-foreground hover:bg-border transition">⬇️ ดาวน์โหลด</a>
                <button onClick={() => setPreview(null)} className="text-muted-foreground hover:text-foreground">✕</button>
              </div>
            </div>
            <div className="flex-1 overflow-auto flex items-center justify-center p-4 bg-muted/20">
              {preview.mimeType?.startsWith("image/") ? (
                <img src={preview.url} alt={preview.name} className="max-w-full max-h-full object-contain rounded-xl" />
              ) : preview.mimeType?.startsWith("video/") ? (
                <video src={preview.url} controls className="max-w-full max-h-full rounded-xl" />
              ) : (
                <div className="text-center text-muted-foreground">
                  <div className="text-6xl mb-3">📄</div>
                  <p className="text-sm">{preview.originalName}</p>
                  <p className="text-xs mt-1">{formatBytes(preview.size)}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
