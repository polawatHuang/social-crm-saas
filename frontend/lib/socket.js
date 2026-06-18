import { io } from "socket.io-client";

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4000";

let socket = null;

export const getSocket = () => socket;

export const connectSocket = (accessToken) => {
  if (socket?.connected) return socket;

  socket = io(SOCKET_URL, {
    auth: { token: accessToken },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5,
  });

  socket.on("connect", () => {
    console.log("[Socket] Connected:", socket.id);
  });

  socket.on("connect_error", (err) => {
    console.warn("[Socket] Connection error:", err.message);
  });

  socket.on("disconnect", (reason) => {
    console.log("[Socket] Disconnected:", reason);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const joinWorkspace = (workspaceId) => {
  socket?.emit("join:workspace", workspaceId);
};

export const joinConversation = (conversationId) => {
  socket?.emit("join:conversation", conversationId);
};

export const leaveConversation = (conversationId) => {
  socket?.emit("leave:conversation", conversationId);
};

export const emitTyping = (conversationId, isTyping) => {
  socket?.emit("agent:typing", { conversationId, isTyping });
};
