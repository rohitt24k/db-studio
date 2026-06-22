import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ConnectPayload } from "@/api/connection.api";

interface ConnectionStore {
  lastPayload: ConnectPayload | null;
  lastMode: "string" | "fields";
  saveCredentials: (payload: ConnectPayload, mode: "string" | "fields") => void;
  clearCredentials: () => void;
}

export const useConnectionStore = create<ConnectionStore>()(
  persist(
    (set) => ({
      lastPayload: null,
      lastMode: "string",
      saveCredentials: (payload, mode) => set({ lastPayload: payload, lastMode: mode }),
      clearCredentials: () => set({ lastPayload: null, lastMode: "string" }),
    }),
    { name: "db-studio-connection" }
  )
);
