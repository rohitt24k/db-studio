import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import type { ApiResponse, McpInfo } from "@/types";

export const mcpApi = {
  getInfo: () => api.get<ApiResponse<McpInfo>>("/mcp/info"),
};

export const mcpKeys = {
  info: () => ["mcp", "info"] as const,
} as const;

export function useMcpInfo() {
  return useQuery({
    queryKey: mcpKeys.info(),
    queryFn: () => mcpApi.getInfo().then((r) => r.data),
    staleTime: 1000 * 60 * 10,
  });
}
