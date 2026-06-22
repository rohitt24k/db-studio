import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type { ApiResponse } from "@/types";

export const tableApi = {
  getRows: (tableName: string, page: number, pageSize: number, schema = "public") =>
    api.get<ApiResponse<{ rows: Record<string, unknown>[]; total: number }>>(
      `/api/v1/tables/${encodeURIComponent(tableName)}/rows`,
      { params: { page, pageSize, schema } }
    ),

  insertRow: (tableName: string, data: Record<string, unknown>, schema = "public") =>
    api.post<ApiResponse<Record<string, unknown>>>(
      `/api/v1/tables/${encodeURIComponent(tableName)}/rows`,
      data,
      { params: { schema } }
    ),

  updateRow: (
    tableName: string,
    primaryKey: Record<string, unknown>,
    data: Record<string, unknown>,
    schema = "public"
  ) =>
    api.put<ApiResponse<Record<string, unknown>>>(
      `/api/v1/tables/${encodeURIComponent(tableName)}/rows`,
      { primaryKey, data },
      { params: { schema } }
    ),

  deleteRow: (tableName: string, primaryKey: Record<string, unknown>, schema = "public") =>
    api.delete<ApiResponse<{ deleted: boolean }>>(
      `/api/v1/tables/${encodeURIComponent(tableName)}/rows`,
      { data: primaryKey, params: { schema } }
    ),
};

export const tableKeys = {
  all: (tableName: string) => ["table", tableName] as const,
  rows: (tableName: string, page: number, pageSize: number, schema: string) =>
    ["table", tableName, "rows", { page, pageSize, schema }] as const,
} as const;

export function useTableRows(tableName: string, page: number, pageSize: number, schema = "public") {
  return useQuery({
    queryKey: tableKeys.rows(tableName, page, pageSize, schema),
    queryFn: () => tableApi.getRows(tableName, page, pageSize, schema).then((r) => r.data),
    enabled: !!tableName,
    staleTime: 1000 * 30,
    placeholderData: (prev) => prev,
  });
}

export function useInsertRow(tableName: string, schema = "public") {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      tableApi.insertRow(tableName, data, schema).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tableKeys.all(tableName) });
    },
  });
}

export function useUpdateRow(tableName: string, schema = "public") {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      primaryKey,
      data,
    }: {
      primaryKey: Record<string, unknown>;
      data: Record<string, unknown>;
    }) => tableApi.updateRow(tableName, primaryKey, data, schema).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tableKeys.all(tableName) });
    },
  });
}

export function useDeleteRow(tableName: string, schema = "public") {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (primaryKey: Record<string, unknown>) =>
      tableApi.deleteRow(tableName, primaryKey, schema).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tableKeys.all(tableName) });
    },
  });
}
