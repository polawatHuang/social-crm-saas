"use client";
import { create } from "zustand";

const useUIStore = create((set) => ({
  sidebarOpen: true,
  aiPanelOpen: false,
  theme: "light",

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (val) => set({ sidebarOpen: val }),
  toggleAiPanel: () => set((s) => ({ aiPanelOpen: !s.aiPanelOpen })),
  setAiPanelOpen: (val) => set({ aiPanelOpen: val }),
  setTheme: (theme) => set({ theme }),
}));

export default useUIStore;
