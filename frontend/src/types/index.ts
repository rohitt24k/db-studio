export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface TableInfo {
  table_name: string;
  row_count: number;
}

export interface ColumnInfo {
  column_name: string;
  data_type: string;
  is_nullable: boolean;
  column_default: string | null;
  is_primary_key: boolean;
  foreign_key?: { foreign_table: string; foreign_column: string };
}

export interface IndexInfo {
  index_name: string;
  columns: string[];
  is_unique: boolean;
}

export interface QueryResult {
  rows: Record<string, unknown>[];
  columns: string[];
  row_count: number;
  execution_time_ms: number;
  truncated: boolean;
}

export type CsvInferredType = "text" | "integer" | "bigint" | "float" | "boolean" | "date" | "timestamp";

export interface CsvColumnPreview {
  original_name: string;
  inferred_type: CsvInferredType;
  sample_values: string[];
}

export interface CsvColumnMapping {
  original_name: string;
  target_name: string;
  type: CsvInferredType;
  include: boolean;
  is_primary_key?: boolean;
  /** Trimmed values that should be inserted as NULL for this column */
  null_values?: string[];
}

export interface CsvImportTarget {
  action: "create" | "insert";
  table_name: string;
  column_mapping?: Record<string, string>;
}

export interface CsvRowProblem {
  column: string;
  value: string;
  issue: string;
  fix: string;
}

export interface CsvRowIssue {
  row: number;
  values: Record<string, string>;
  problems: CsvRowProblem[];
}

export interface CsvValidationResult {
  total_rows: number;
  valid_count: number;
  invalid_count: number;
  issues: CsvRowIssue[];
  truncated: boolean;
}

export interface CsvImportResult {
  rows_inserted: number;
  rows_skipped: number;
  rows_duplicate: number;
  skipped_details: Array<{ row: number; error: string }>;
}

export type ImportTaskStatus = "pending" | "running" | "completed" | "failed";

export interface TaskProgress {
  total: number;
  processed: number;
  inserted: number;
  skipped: number;
}

export interface ImportTask {
  id: string;
  status: ImportTaskStatus;
  progress: TaskProgress;
  result?: CsvImportResult;
  error?: string;
  created_at: number;
}

export interface McpInfo {
  endpoint: string;
  transport: string;
  method: string;
  tools: string[];
  db_connected: boolean;
  usage: string;
}
