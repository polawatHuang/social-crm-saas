"use client";
import { create } from "zustand";

const useInboxStore = create((set, get) => ({
  conversations: [],
  activeConversationId: null,
  messages: {},
  typingUsers: {},

  setConversations: (conversations) => set({ conversations }),

  addConversation: (conversation) =>
    set((s) => {
      const exists = s.conversations.find((c) => c.id === conversation.id);
      if (exists) return {};
      return { conversations: [conversation, ...s.conversations] };
    }),

  updateConversation: (conversation) =>
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === conversation.id ? { ...c, ...conversation } : c
      ),
    })),

  setActiveConversation: (id) => set({ activeConversationId: id }),

  setMessages: (conversationId, messages) =>
    set((s) => ({ messages: { ...s.messages, [conversationId]: messages } })),

  addMessage: (conversationId, message) =>
    set((s) => ({
      messages: {
        ...s.messages,
        [conversationId]: [...(s.messages[conversationId] || []), message],
      },
    })),

  setTyping: (conversationId, userId, isTyping) =>
    set((s) => ({
      typingUsers: {
        ...s.typingUsers,
        [conversationId]: isTyping
          ? { ...s.typingUsers[conversationId], [userId]: true }
          : Object.fromEntries(
              Object.entries(s.typingUsers[conversationId] || {}).filter(([k]) => k !== userId)
            ),
      },
    })),

  incrementUnread: (conversationId) =>
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === conversationId ? { ...c, unreadCount: (c.unreadCount || 0) + 1 } : c
      ),
    })),

  clearUnread: (conversationId) =>
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === conversationId ? { ...c, unreadCount: 0 } : c
      ),
    })),
}));

export default useInboxStore;
