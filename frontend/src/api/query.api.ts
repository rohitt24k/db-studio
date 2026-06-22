import { useMutation } from "@tanstack/react-query";
import { api } from "./client";
import type { ApiResponse, QueryResult } from "@/types";

export const queryApi = {
  execute: (sql: string) =>
    api.post<ApiResponse<QueryResult>>("/api/v1/query", { sql }),
};

export function useExecuteQuery() {
  return useMutation({
    mutationFn: (sql: string) => queryApi.execute(sql).then((r) => r.data),
  });
}
