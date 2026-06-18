"use client";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../../lib/api";
import useInboxStore from "../../../store/inboxStore";
import InboxSidebar from "../../../components/inbox/InboxSidebar";
import ChatWindow from "../../../components/inbox/ChatWindow";
import CustomerPanel from "../../../components/inbox/CustomerPanel";

export default function InboxPage() {
  const { setConversations, setActiveConversation } = useInboxStore();
  const [selectedConv, setSelectedConv] = useState(null);
  const [platformFilter, setPlatformFilter] = useState("");

  const { data: convData, isLoading } = useQuery({
    queryKey: ["conversations", platformFilter],
    queryFn: () =>
      api.get("/conversations", {
        params: {
          limit: 50,
          ...(platformFilter ? { platform: platformFilter } : {}),
        },
      }).then((r) => r.data.data),
    refetchInterval: 30000,
  });

  useEffect(() => {
    if (convData) setConversations(Array.isArray(convData) ? convData : []);
  }, [convData]);

  // Clear selected conversation when platform filter changes
  useEffect(() => {
    setSelectedConv(null);
    setActiveConversation(null);
  }, [platformFilter]);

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
        platformFilter={platformFilter}
        onPlatformChange={setPlatformFilter}
      />

      {/* Center: Chat Window */}
      {selectedConv ? (
        <ChatWindow conversation={selectedConv} />
      ) : (
        <div className="flex-1 flex items-center justify-center bg-background">
          <div className="text-center text-muted-foreground">
            <div className="text-6xl mb-4">💬</div>
            <h3 className="text-lg font-semibold text-foreground">เลือกการสนทนา</h3>
            <p className="text-sm mt-1">เลือกการสนทนาจากรายการทางซ้าย</p>
          </div>
        </div>
      )}

      {/* Right: Customer Profile */}
      {selectedConv && <CustomerPanel customerId={selectedConv.customerId} />}
    </div>
  );
}
