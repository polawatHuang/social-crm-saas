"use client";
import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../lib/api";
import useInboxStore from "../../store/inboxStore";
import useAuthStore from "../../store/authStore";
import { joinConversation, leaveConversation, emitTyping } from "../../lib/socket";
import { cn, formatRelativeTime, generateAvatar, getPlatformLabel } from "../../lib/utils";

export default function ChatWindow({ conversation }) {
  const qc = useQueryClient();
  const { messages, addMessage, setMessages, clearUnread, typingUsers } = useInboxStore();
  const { user } = useAuthStore();
  const [input, setInput] = useState("");
  const [isNote, setIsNote] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const convMessages = messages[conversation.id] || [];
  const typingInConv = Object.keys(typingUsers[conversation.id] || {}).length > 0;

  const { isLoading } = useQuery({
    queryKey: ["messages", conversation.id],
    queryFn: async () => {
      const res = await api.get(`/messages/conversation/${conversation.id}`);
      setMessages(conversation.id, res.data.data);
      return res.data.data;
    },
    enabled: !!conversation.id,
  });

  useEffect(() => {
    if (conversation.id) {
      joinConversation(conversation.id);
      clearUnread(conversation.id);
    }
    return () => {
      if (conversation.id) leaveConversation(conversation.id);
    };
  }, [conversation.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [convMessages]);

  const sendMutation = useMutation({
    mutationFn: (data) =>
      api.post(`/messages/conversation/${conversation.id}${isNote ? "/note" : ""}`, data),
    onSuccess: (res) => {
      addMessage(conversation.id, res.data.data);
      setInput("");
    },
  });

  const handleSend = () => {
    if (!input.trim()) return;
    sendMutation.mutate({ content: input });
    emitTyping(conversation.id, false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTyping = (e) => {
    setInput(e.target.value);
    emitTyping(conversation.id, e.target.value.length > 0);
  };

  const handleAiReply = async () => {
    setAiLoading(true);
    try {
      const res = await api.post("/ai/reply-suggestion", { conversationId: conversation.id });
      setInput(res.data.data.suggestion);
      inputRef.current?.focus();
    } catch {
    } finally {
      setAiLoading(false);
    }
  };

  const updateStatus = async (status) => {
    await api.patch(`/conversations/${conversation.id}`, { status });
    qc.invalidateQueries(["conversations"]);
  };

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 min-w-0">
      {/* Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-border flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
            {generateAvatar(conversation.customer?.name)}
          </div>
          <div>
            <div className="font-medium text-foreground text-sm">{conversation.customer?.name}</div>
            <div className="text-xs text-muted-foreground">{getPlatformLabel(conversation.channel?.platform)}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {conversation.assignedAgent && (
            <span className="text-xs text-muted-foreground">
              👤 {conversation.assignedAgent.name}
            </span>
          )}
          <select
            defaultValue={conversation.status}
            onChange={(e) => updateStatus(e.target.value)}
            className="text-xs px-2 py-1 rounded-lg border border-input bg-background focus:outline-none"
          >
            <option value="OPEN">OPEN</option>
            <option value="PENDING">PENDING</option>
            <option value="RESOLVED">RESOLVED</option>
            <option value="CLOSED">CLOSED</option>
          </select>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground text-sm">กำลังโหลด...</div>
        ) : (
          convMessages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} currentUserId={user?.id} />
          ))
        )}
        {typingInConv && (
          <div className="flex items-center gap-2 text-muted-foreground text-xs">
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <div key={i} className="w-1.5 h-1.5 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
            <span>กำลังพิมพ์...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-border p-3 bg-white dark:bg-slate-900">
        {/* Note toggle */}
        <div className="flex items-center gap-2 mb-2">
          <button
            onClick={() => setIsNote(false)}
            className={cn("text-xs px-3 py-1 rounded-lg transition", !isNote ? "bg-primary text-white" : "bg-muted text-muted-foreground")}
          >
            💬 ตอบกลับ
          </button>
          <button
            onClick={() => setIsNote(true)}
            className={cn("text-xs px-3 py-1 rounded-lg transition", isNote ? "bg-yellow-500 text-white" : "bg-muted text-muted-foreground")}
          >
            📝 Note ภายใน
          </button>
          <button
            onClick={handleAiReply}
            disabled={aiLoading}
            className="ml-auto text-xs px-3 py-1 rounded-lg bg-linear-to-r from-primary to-secondary text-white hover:opacity-90 transition disabled:opacity-50"
          >
            {aiLoading ? "กำลังคิด..." : "✨ AI Reply"}
          </button>
        </div>

        <div className={cn("flex items-end gap-2", isNote && "bg-yellow-50 dark:bg-yellow-950/20 rounded-xl p-2")}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={handleTyping}
            onKeyDown={handleKeyDown}
            rows={2}
            placeholder={isNote ? "เขียน note ภายใน (ลูกค้าไม่เห็น)..." : "พิมพ์ข้อความ..."}
            className="flex-1 resize-none bg-transparent text-sm focus:outline-none text-foreground placeholder:text-muted-foreground"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || sendMutation.isPending}
            className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center disabled:opacity-40 transition hover:bg-primary/90 flex-shrink-0"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message, currentUserId }) {
  const isAgent = message.senderType === "AGENT";
  const isOwn = isAgent && message.senderId === currentUserId;
  const isNote = message.isInternal;

  return (
    <div className={cn("flex", isOwn ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[70%]", isNote && "opacity-80")}>
        {!isOwn && (
          <div className="text-xs text-muted-foreground mb-1 ml-1">
            {message.senderType === "CUSTOMER" ? "ลูกค้า" : message.sender?.name}
          </div>
        )}
        <div
          className={cn(
            "rounded-2xl px-4 py-2.5 text-sm",
            isOwn ? "bg-primary text-white rounded-br-sm" : "bg-muted text-foreground rounded-bl-sm",
            isNote && "bg-yellow-100 dark:bg-yellow-900/40 text-yellow-800 dark:text-yellow-200 border border-yellow-200 dark:border-yellow-800"
          )}
        >
          {isNote && <span className="text-xs font-medium block mb-1">📝 Internal Note</span>}
          {message.contentType === "IMAGE" && message.attachmentUrl ? (
            <img src={message.attachmentUrl} alt="attachment" className="max-w-full rounded-xl" />
          ) : (
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          )}
        </div>
        <div className={cn("text-xs text-muted-foreground mt-1", isOwn ? "text-right mr-1" : "ml-1")}>
          {formatRelativeTime(message.createdAt)}
        </div>
      </div>
    </div>
  );
}
