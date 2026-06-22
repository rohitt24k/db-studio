import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import type { ApiResponse, ColumnInfo, IndexInfo, TableInfo } from "@/types";

export const schemaApi = {
  listTables: (schema = "public") =>
    api.get<ApiResponse<TableInfo[]>>("/api/v1/schema/tables", { params: { schema } }),

  describeTable: (tableName: string, schema = "public") =>
    api.get<ApiResponse<{ columns: ColumnInfo[]; indexes: IndexInfo[] }>>(
      `/api/v1/schema/tables/${encodeURIComponent(tableName)}`,
      { params: { schema } }
    ),
};

export const schemaKeys = {
  all: () => ["schema"] as const,
  tables: (schema: string) => ["schema", "tables", schema] as const,
  table: (tableName: string, schema: string) => ["schema", "table", tableName, schema] as const,
} as const;

export function useListTables(schema = "public") {
  return useQuery({
    queryKey: schemaKeys.tables(schema),
    queryFn: () => schemaApi.listTables(schema).then((r) => r.data),
    staleTime: 1000 * 60 * 5,
  });
}

export function useDescribeTable(tableName: string | null, schema = "public") {
  return useQuery({
    queryKey: schemaKeys.table(tableName ?? "", schema),
    queryFn: () => schemaApi.describeTable(tableName!, schema).then((r) => r.data),
    enabled: !!tableName,
    staleTime: 1000 * 60 * 5,
  });
}
