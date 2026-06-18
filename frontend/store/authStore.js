"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { connectSocket, disconnectSocket, joinWorkspace } from "../lib/socket";

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      workspace: null,
      org: null,

      setAuth: ({ user, accessToken, workspace, org }) => {
        set({ user, accessToken, workspace, org });
        if (accessToken) {
          const s = connectSocket(accessToken);
          if (workspace?.id) {
            s.on("connect", () => joinWorkspace(workspace.id));
            if (s.connected) joinWorkspace(workspace.id);
          }
        }
      },

      setWorkspace: (workspace) => {
        set({ workspace });
        if (workspace?.id) joinWorkspace(workspace.id);
      },

      updateUser: (updates) => set((state) => ({ user: { ...state.user, ...updates } })),

      logout: () => {
        disconnectSocket();
        set({ user: null, accessToken: null, workspace: null, org: null });
      },

      isAuthenticated: () => !!get().accessToken && !!get().user,
    }),
    {
      name: "auth-storage",
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        workspace: state.workspace,
        org: state.org,
      }),
    }
  )
);

export default useAuthStore;
