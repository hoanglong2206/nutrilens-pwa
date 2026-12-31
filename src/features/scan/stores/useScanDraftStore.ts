"use client";

import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import type { ScanDraftResult } from "../types";

interface ScanDraftState {
  draft: ScanDraftResult | null;
  setDraft: (draft: ScanDraftResult) => void;
  clearDraft: () => void;
}

const safeSessionStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window === "undefined") return null;
    try {
      return window.sessionStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(name, value);
    } catch {
      // Bỏ qua nếu ảnh preview vượt quota sessionStorage; dữ liệu vẫn giữ trong memory store.
    }
  },
  removeItem: (name) => {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.removeItem(name);
    } catch {
      // noop
    }
  },
};

export const useScanDraftStore = create<ScanDraftState>()(
  persist(
    (set) => ({
      draft: null,
      setDraft: (draft) => set({ draft }),
      clearDraft: () => set({ draft: null }),
    }),
    {
      name: "nutrilens-scan-draft",
      storage: createJSONStorage(() => safeSessionStorage),
    },
  ),
);
