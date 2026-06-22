import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type { ApiResponse } from "@/types";

export interface ConnectPayload {
  connectionString?: string;
  host?: string;
  port?: string;
  database?: string;
  user?: string;
  password?: string;
}

export const connectionApi = {
  getStatus: () =>
    api.get<ApiResponse<{ connected: boolean }>>("/api/v1/connection/status"),

  connect: (payload: ConnectPayload) =>
    api.post<ApiResponse<{ connected: boolean }>>("/api/v1/connection/connect", payload),

  disconnect: () =>
    api.post<ApiResponse<{ connected: boolean }>>("/api/v1/connection/disconnect"),
};

export const connectionKeys = {
  status: () => ["connection", "status"] as const,
} as const;

export function useConnectionStatus() {
  return useQuery({
    queryKey: connectionKeys.status(),
    queryFn: () => connectionApi.getStatus().then((r) => r.data),
    staleTime: 1000 * 30,
  });
}

export function useConnect() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ConnectPayload) =>
      connectionApi.connect(payload).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: connectionKeys.status() });
    },
  });
}

export function useDisconnect() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => connectionApi.disconnect().then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: connectionKeys.status() });
    },
  });
}
