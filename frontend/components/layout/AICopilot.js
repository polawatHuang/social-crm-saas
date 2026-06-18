"use client";
import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import useUIStore from "../../store/uiStore";
import useAuthStore from "../../store/authStore";
import api from "../../lib/api";

export default function AICopilot() {
  const { aiPanelOpen, setAiPanelOpen } = useUIStore();
  const { workspace } = useAuthStore();
  const [messages, setMessages] = useState([
    { role: "assistant", content: "สวัสดีครับ! ผมคือ AI Copilot ของคุณ พร้อมช่วยงาน CRM, Content, Analytics และอื่นๆ 🤖" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: "user", content: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    try {
      const res = await api.post("/ai/chat", {
        messages: [...messages, userMsg].map((m) => ({ role: m.role, content: m.content })),
        context: { workspaceName: workspace?.name },
      });
      setMessages((prev) => [...prev, { role: "assistant", content: res.data.data.reply }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "ขออภัย เกิดข้อผิดพลาด กรุณาลองใหม่" }]);
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    { label: "📊 สรุปรายงาน", prompt: "สรุปภาพรวมธุรกิจให้ฉันฟังหน่อย" },
    { label: "✍️ สร้างคาแคปชัน", prompt: "ช่วยสร้าง caption สำหรับ Facebook post" },
    { label: "💡 แนะนำ Campaign", prompt: "แนะนำ Campaign สำหรับเดือนนี้" },
  ];

  return (
    <>
      {/* Floating button */}
      {!aiPanelOpen && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          onClick={() => setAiPanelOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-linear-to-br from-primary to-secondary text-white shadow-lg flex items-center justify-center text-2xl hover:scale-110 transition-transform"
        >
          ✨
        </motion.button>
      )}

      {/* Panel */}
      <AnimatePresence>
        {aiPanelOpen && (
          <motion.div
            initial={{ x: 400, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 400, opacity: 0 }}
            transition={{ type: "spring", damping: 25 }}
            className="fixed right-0 top-0 h-full w-96 z-50 bg-white dark:bg-slate-900 border-l border-border shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="h-16 flex items-center justify-between px-4 border-b border-border bg-linear-to-r from-primary/5 to-secondary/5">
              <div className="flex items-center gap-2">
                <span className="text-xl">✨</span>
                <div>
                  <div className="font-semibold text-foreground text-sm">AI Copilot</div>
                  <div className="text-xs text-muted-foreground">Powered by MiniMax AI</div>
                </div>
              </div>
              <button
                onClick={() => setAiPanelOpen(false)}
                className="p-1.5 rounded-lg hover:bg-muted transition text-muted-foreground"
              >
                ✕
              </button>
            </div>

            {/* Quick Actions */}
            <div className="flex gap-2 p-3 border-b border-border overflow-x-auto">
              {quickActions.map((a) => (
                <button
                  key={a.label}
                  onClick={() => { setInput(a.prompt); }}
                  className="flex-shrink-0 text-xs px-3 py-1.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition"
                >
                  {a.label}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                      m.role === "user"
                        ? "bg-primary text-white rounded-br-sm"
                        : "bg-muted text-foreground rounded-bl-sm"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-muted rounded-2xl rounded-bl-sm px-4 py-2.5">
                    <div className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <div key={i} className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-border">
              <div className="flex items-end gap-2">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                  placeholder="ถามอะไรก็ได้..."
                  rows={2}
                  className="flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
                <button
                  onClick={send}
                  disabled={loading || !input.trim()}
                  className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center disabled:opacity-40 transition hover:bg-primary/90"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
