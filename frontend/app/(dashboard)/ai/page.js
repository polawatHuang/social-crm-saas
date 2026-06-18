"use client";
import { useState } from "react";
import api from "../../../lib/api";
import { cn } from "../../../lib/utils";

const TOOLS = [
  { id: "caption", label: "✍️ สร้าง Caption", desc: "สร้างแคปชั่นสำหรับโพสต์โซเชียลมีเดีย" },
  { id: "hashtags", label: "#️⃣ สร้าง Hashtags", desc: "แนะนำ hashtag ที่เหมาะสม" },
  { id: "campaign", label: "🚀 วางแผน Campaign", desc: "สร้างแผนแคมเปญการตลาด" },
  { id: "sentiment", label: "💡 วิเคราะห์ Sentiment", desc: "วิเคราะห์ความรู้สึกจากข้อความ" },
  { id: "report", label: "📊 สร้าง Report", desc: "สรุปรายงานจากข้อมูลธุรกิจ" },
  { id: "monthlyPlan", label: "📅 แผนคอนเทนต์รายเดือน", desc: "วางแผนคอนเทนต์ทั้งเดือน" },
];

export default function AIPage() {
  const [activeTool, setActiveTool] = useState("caption");
  const [input, setInput] = useState("");
  const [platform, setPlatform] = useState("FACEBOOK_PAGE");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRun = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setResult("");
    try {
      let res;
      switch (activeTool) {
        case "caption":
          res = await api.post("/ai/generate-caption", { topic: input, platform });
          setResult(res.data.data.caption);
          break;
        case "hashtags":
          res = await api.post("/ai/generate-hashtags", { topic: input, platform });
          setResult(Array.isArray(res.data.data.hashtags) ? res.data.data.hashtags.join(" ") : res.data.data.hashtags);
          break;
        case "campaign":
          res = await api.post("/ai/generate-campaign", { brief: input });
          setResult(typeof res.data.data === "string" ? res.data.data : JSON.stringify(res.data.data, null, 2));
          break;
        case "sentiment":
          res = await api.post("/ai/sentiment-analysis", { text: input });
          setResult(JSON.stringify(res.data.data, null, 2));
          break;
        case "report":
          res = await api.post("/ai/generate-report", { query: input });
          setResult(res.data.data.report || JSON.stringify(res.data.data, null, 2));
          break;
        case "monthlyPlan":
          res = await api.post("/ai/monthly-plan", { theme: input, platform });
          setResult(typeof res.data.data === "string" ? res.data.data : JSON.stringify(res.data.data, null, 2));
          break;
      }
    } catch (err) {
      setResult("เกิดข้อผิดพลาด: " + (err.response?.data?.error?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const activeTool_ = TOOLS.find((t) => t.id === activeTool);

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">AI Assistant</h1>
        <p className="text-muted-foreground text-sm mt-1">เครื่องมือ AI สำหรับธุรกิจ powered by MiniMax</p>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-6">
        {TOOLS.map((tool) => (
          <button
            key={tool.id}
            onClick={() => { setActiveTool(tool.id); setResult(""); setInput(""); }}
            className={cn(
              "p-4 rounded-2xl border text-left transition",
              activeTool === tool.id
                ? "bg-primary/5 border-primary text-foreground"
                : "bg-white dark:bg-slate-900 border-border text-foreground hover:border-primary/40"
            )}
          >
            <div className="text-base font-semibold mb-1">{tool.label}</div>
            <div className="text-xs text-muted-foreground">{tool.desc}</div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Input */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-5">
          <h3 className="font-semibold text-foreground mb-3">{activeTool_.label}</h3>

          {(activeTool === "caption" || activeTool === "hashtags" || activeTool === "monthlyPlan") && (
            <div className="mb-3">
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Platform</label>
              <select value={platform} onChange={(e) => setPlatform(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none">
                <option value="FACEBOOK_PAGE">Facebook</option>
                <option value="INSTAGRAM">Instagram</option>
                <option value="TIKTOK">TikTok</option>
                <option value="LINE_OA">LINE OA</option>
              </select>
            </div>
          )}

          <div className="mb-4">
            <label className="text-xs font-medium text-muted-foreground mb-1 block">
              {activeTool === "caption" || activeTool === "hashtags" ? "หัวข้อ/สินค้า" :
                activeTool === "campaign" ? "Brief แคมเปญ" :
                activeTool === "sentiment" ? "ข้อความที่ต้องการวิเคราะห์" :
                activeTool === "report" ? "คำถามเกี่ยวกับข้อมูล" :
                "ธีมคอนเทนต์รายเดือน"}
            </label>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={6}
              placeholder="พิมพ์ข้อมูล..."
              className="w-full resize-none px-3 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <button
            onClick={handleRun}
            disabled={!input.trim() || loading}
            className="w-full py-3 rounded-xl bg-linear-to-r from-primary to-secondary text-white text-sm font-semibold disabled:opacity-40 hover:opacity-90 transition"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                กำลังประมวลผล...
              </span>
            ) : "✨ สร้างด้วย AI"}
          </button>
        </div>

        {/* Result */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-border p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-foreground">ผลลัพธ์</h3>
            {result && (
              <button
                onClick={() => navigator.clipboard.writeText(result)}
                className="text-xs px-2 py-1 rounded-lg bg-muted text-muted-foreground hover:bg-border transition"
              >
                📋 คัดลอก
              </button>
            )}
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-48">
              <div className="text-center">
                <div className="w-10 h-10 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">AI กำลังคิด...</p>
              </div>
            </div>
          ) : result ? (
            <div className="bg-muted/50 rounded-xl p-4 min-h-48">
              <pre className="text-sm text-foreground whitespace-pre-wrap font-sans">{result}</pre>
            </div>
          ) : (
            <div className="flex items-center justify-center h-48 text-center text-muted-foreground">
              <div>
                <div className="text-4xl mb-2">🤖</div>
                <p className="text-sm">กรอกข้อมูลและกด "สร้างด้วย AI"</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
