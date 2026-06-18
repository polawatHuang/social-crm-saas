"use client";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../../lib/api";
import useInboxStore from "../../../store/inboxStore";
import InboxSidebar from "../../../components/inbox/InboxSidebar";
import ChatWindow from "../../../components/inbox/ChatWindow";
import CustomerPanel from "../../../components/inbox/CustomerPanel";

export default function InboxPage() {
  const { activeConversationId, setConversations, setActiveConversation } = useInboxStore();
  const [selectedConv, setSelectedConv] = useState(null);

  const { data: convData, isLoading } = useQuery({
    queryKey: ["conversations"],
    queryFn: () => api.get("/conversations").then((r) => r.data.data),
    refetchInterval: 30000,
  });

  useEffect(() => {
    if (convData) setConversations(convData);
  }, [convData]);

  const handleSelectConversation = (conv) => {
    setSelectedConv(conv);
    setActiveConversation(conv.id);
  };

  return (
    <div className="flex h-full">
      {/* Left: Conversation List */}
      <InboxSidebar
        loading={isLoading}
        onSelect={handleSelectConversation}
        activeId={selectedConv?.id}
      />

      {/* Center: Chat Window */}
      {selectedConv ? (
        <ChatWindow conversation={selectedConv} />
      ) : (
        <div className="flex-1 flex items-center justify-center bg-background">
          <div className="text-center">
            <div className="text-6xl mb-4">💬</div>
            <h3 className="text-lg font-medium text-foreground">เลือกการสนทนา</h3>
            <p className="text-muted-foreground text-sm mt-1">เลือกการสนทนาจากรายการทางซ้าย</p>
          </div>
        </div>
      )}

      {/* Right: Customer Profile */}
      {selectedConv && <CustomerPanel customerId={selectedConv.customerId} />}
    </div>
  );
}
