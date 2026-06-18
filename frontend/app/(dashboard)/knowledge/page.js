"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../../lib/api";
import { formatDate, cn } from "../../../lib/utils";

const TYPES = ["ทั้งหมด", "FAQ", "ARTICLE", "SOP", "TRAINING"];

export default function KnowledgePage() {
  const qc = useQueryClient();
  const [typeFilter, setTypeFilter] = useState("ทั้งหมด");
  const [search, setSearch] = useState("");
  const [aiSearch, setAiSearch] = useState("");
  const [aiResult, setAiResult] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", type: "ARTICLE", content: "", tags: "" });

  const { data, isLoading } = useQuery({
    queryKey: ["knowledge", { typeFilter, search }],
    queryFn: () => api.get("/knowledge", {
      params: {
        type: typeFilter !== "ทั้งหมด" ? typeFilter : undefined,
        search: search || undefined,
      },
    }).then((r) => r.data.data),
  });

  const createMutation = useMutation({
    mutationFn: (d) => api.post("/knowledge", d),
    onSuccess: () => { qc.invalidateQueries(["knowledge"]); setShowForm(false); setForm({ title: "", type: "ARTICLE", content: "", tags: "" }); },
  });

  const handleAiSearch = async () => {
    if (!aiSearch.trim()) return;
    setAiLoading(true);
    setAiResult("");
    try {
      const res = await api.post("/knowledge/ai-search", { query: aiSearch });
      setAiResult(res.data.data.aiAnswer || "ไม่พบข้อมูลที่ตรงกัน");
    } catch {
      setAiResult("ไม่พบข้อมูลที่เกี่ยวข้อง");
    } finally {
      setAiLoading(false);
    }
  };

  const articles = data || [];

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Knowledge Base</h1>
          <p className="text-muted-foreground text-sm mt-1">คลังความรู้และ FAQ</p>
        </div>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition">
          + เพิ่มบทความ
        </button>
      </div>

      {/* AI Search */}
      <div className="bg-linear-to-r from-primary/5 to-secondary/5 rounded-2xl border border-border p-4 mb-6">
        <div className="flex gap-2">
          <input
            value={aiSearch}
            onChange={(e) => setAiSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAiSearch()}
            placeholder="✨ ถามคำถาม — AI จะค้นหาและตอบจาก Knowledge Base..."
            className="flex-1 px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <button onClick={handleAiSearch} disabled={!aiSearch.trim() || aiLoading}
            className="px-4 py-2 rounded-xl bg-linear-to-r from-primary to-secondary text-white text-sm font-medium disabled:opacity-50">
            {aiLoading ? "กำลังค้นหา..." : "ค้นหา"}
          </button>
        </div>
        {aiResult && (
          <div className="mt-3 p-3 bg-white dark:bg-slate-800 rounded-xl border border-border">
            <p className="text-xs font-medium text-muted-foreground mb-1">🤖 AI ตอบ:</p>
            <p className="text-sm text-foreground whitespace-pre-wrap">{aiResult}</p>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex gap-1">
          {TYPES.map((t) => (
            <button key={t} onClick={() => setTypeFilter(t)}
              className={cn("px-3 py-1.5 rounded-xl text-xs font-medium transition",
                typeFilter === t ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-border")}>
              {t}
            </button>
          ))}
        </div>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ค้นหาบทความ..."
          className="flex-1 max-w-xs px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
      </div>

      {/* Articles Grid */}
      {isLoading ? (
        <div className="grid grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="animate-pulse h-32 bg-muted rounded-2xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {articles.map((article) => (
            <button key={article.id} onClick={() => setSelectedArticle(article)}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-4 text-left hover:shadow-md hover:border-primary/30 transition">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">{article.type}</span>
                {article.isAiIndexed && <span className="text-xs text-primary">✨ AI</span>}
              </div>
              <h3 className="text-sm font-semibold text-foreground mb-2 line-clamp-2">{article.title}</h3>
              <p className="text-xs text-muted-foreground line-clamp-3">{article.content}</p>
              <div className="flex items-center justify-between mt-3">
                <div className="flex gap-1 flex-wrap">
                  {(article.tags || []).slice(0, 2).map((tag, i) => (
                    <span key={i} className="text-xs px-1.5 py-0.5 bg-primary/10 text-primary rounded-full">#{tag}</span>
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">{formatDate(article.updatedAt)}</span>
              </div>
            </button>
          ))}
        </div>
      )}
      {articles.length === 0 && !isLoading && (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-border">
          <div className="text-5xl mb-3">📚</div>
          <p className="text-muted-foreground">ยังไม่มีบทความ</p>
        </div>
      )}

      {/* Article Detail Modal */}
      {selectedArticle && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border w-full max-w-2xl p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground font-medium">{selectedArticle.type}</span>
              </div>
              <button onClick={() => setSelectedArticle(null)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>
            <h2 className="text-xl font-bold text-foreground mb-4">{selectedArticle.title}</h2>
            <div className="prose prose-sm max-w-none text-foreground">
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{selectedArticle.content}</p>
            </div>
            {(selectedArticle.tags || []).length > 0 && (
              <div className="flex gap-2 mt-4">
                {selectedArticle.tags.map((tag, i) => (
                  <span key={i} className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full">#{tag}</span>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-4">อัปเดตล่าสุด: {formatDate(selectedArticle.updatedAt)}</p>
          </div>
        </div>
      )}

      {/* Create Article Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border w-full max-w-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-foreground">เพิ่มบทความใหม่</h2>
              <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">หัวข้อ</label>
                <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" placeholder="หัวข้อบทความ" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">ประเภท</label>
                <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none">
                  {["FAQ", "ARTICLE", "SOP", "TRAINING"].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">เนื้อหา</label>
                <textarea value={form.content} onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                  rows={8} className="w-full resize-none px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="เนื้อหาบทความ..." />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Tags (คั่นด้วยเครื่องหมายจุลภาค)</label>
                <input value={form.tags} onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="สินค้า, นโยบาย, การคืนสินค้า" />
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button onClick={() => setShowForm(false)} className="flex-1 py-2 rounded-xl border border-border text-sm text-muted-foreground">ยกเลิก</button>
              <button onClick={() => createMutation.mutate({ ...form, tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean) })}
                disabled={!form.title || !form.content || createMutation.isPending}
                className="flex-1 py-2 rounded-xl bg-primary text-white text-sm font-medium disabled:opacity-40">
                {createMutation.isPending ? "กำลังบันทึก..." : "บันทึก"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
