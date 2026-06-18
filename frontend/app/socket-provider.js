"use client";
import { useEffect } from "react";
import useAuthStore from "../store/authStore";
import useInboxStore from "../store/inboxStore";
import useNotificationStore from "../store/notificationStore";
import { connectSocket, disconnectSocket, joinWorkspace } from "../lib/socket";
import { getSocket } from "../lib/socket";

export default function SocketProvider({ children }) {
  const { accessToken, workspace } = useAuthStore();
  const { addConversation, updateConversation, addMessage, setTyping } = useInboxStore();
  const { addNotification } = useNotificationStore();

  useEffect(() => {
    if (!accessToken) return;

    const socket = connectSocket(accessToken);

    if (workspace?.id) {
      const handleConnect = () => joinWorkspace(workspace.id);
      socket.on("connect", handleConnect);
      if (socket.connected) joinWorkspace(workspace.id);
    }

    socket.on("conversation:new", addConversation);
    socket.on("conversation:updated", updateConversation);

    socket.on("message:new", (message) => {
      addMessage(message.conversationId, message);
    });

    socket.on("agent:typing", ({ conversationId, userId, isTyping }) => {
      setTyping(conversationId, userId, isTyping);
    });

    socket.on("notification:new", addNotification);

    return () => {
      socket.off("conversation:new", addConversation);
      socket.off("conversation:updated", updateConversation);
      socket.off("message:new");
      socket.off("agent:typing");
      socket.off("notification:new", addNotification);
    };
  }, [accessToken, workspace?.id]);

  return children;
}
