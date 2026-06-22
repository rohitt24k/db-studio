import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "./client";
import type {
  ApiResponse,
  CsvColumnMapping,
  CsvColumnPreview,
  CsvImportTarget,
  CsvValidationResult,
  ImportTask,
} from "@/types";

export const csvApi = {
  preview: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post<ApiResponse<{ columns: CsvColumnPreview[] }>>(
      "/api/v1/csv/preview",
      form,
      { headers: { "Content-Type": "multipart/form-data" } }
    );
  },

  validate: (csv: string, columns: CsvColumnMapping[]) =>
    api.post<ApiResponse<CsvValidationResult>>("/api/v1/csv/validate", { csv, columns }),

  import: (
    csv: string,
    columns: CsvColumnMapping[],
    target: CsvImportTarget,
    on_error: "stop" | "skip" = "stop"
  ) =>
    api.post<ApiResponse<{ task_id: string }>>("/api/v1/csv/import", { csv, columns, target, on_error }),

  getImportStatus: (taskId: string) =>
    api.get<ApiResponse<ImportTask>>(`/api/v1/csv/import/status/${taskId}`),
};

export const csvKeys = {
  importStatus: (taskId: string) => ["csv", "import", "status", taskId] as const,
} as const;

export function useCsvPreview() {
  return useMutation({
    mutationFn: (file: File) => csvApi.preview(file).then((r) => r.data),
  });
}

export function useCsvValidate() {
  return useMutation({
    mutationFn: ({ csv, columns }: { csv: string; columns: CsvColumnMapping[] }) =>
      csvApi.validate(csv, columns).then((r) => r.data),
  });
}

export function useCsvImport() {
  return useMutation({
    mutationFn: ({
      csv,
      columns,
      target,
      on_error = "stop",
    }: {
      csv: string;
      columns: CsvColumnMapping[];
      target: CsvImportTarget;
      on_error?: "stop" | "skip";
    }) => csvApi.import(csv, columns, target, on_error).then((r) => r.data),
  });
}

export function useCsvImportStatus(taskId: string | null) {
  return useQuery({
    queryKey: csvKeys.importStatus(taskId ?? ""),
    queryFn: () => csvApi.getImportStatus(taskId!).then((r) => r.data),
    enabled: !!taskId,
    gcTime: 1000 * 60 * 5,
    refetchInterval: (query) => {
      const status = (query.state.data as ApiResponse<ImportTask> | undefined)?.data?.status;
      if (status === "completed" || status === "failed") return false;
      return 1500;
    },
  });
}
