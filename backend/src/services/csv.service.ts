import { parse } from "csv-parse/sync";
import { getPool } from "../lib/db";
import { CsvColumnMapping, CsvColumnPreview, CsvImportTarget, CsvInferredType } from "../types";

const MAX_ISSUES_RETURNED = 200;

const PARSE_OPTS = { columns: (h: string[]) => h.map((c) => c.trim()), skip_empty_lines: true, relax_column_count: true };

// Values that look like nulls and should be ignored during type inference
const NULL_LIKE = new Set(["null", "NULL", "na", "NA", "n/a", "N/A", "none", "None", "NONE", "nil", "NIL", "-", "?", "#n/a", "#N/A"]);

// Strip UTF-8 BOM (﻿) that Excel and some Windows tools prepend
function stripBom(s: string): string {
  return s.charCodeAt(0) === 0xFEFF ? s.slice(1) : s;
}

// Strip comma thousand-separators from Western (1,234,567) and Indian (12,34,567) formatted numbers.
// Only acts on strings that look like numbers — avoids mangling text that happens to contain commas.
function normalizeNumeric(v: string): string {
  if (/^-?\d+(,\d+)*(\.\d+)?([eE][+-]?\d+)?$/.test(v)) return v.replace(/,/g, "");
  return v;
}

// ─── type inference ──────────────────────────────────────────────────────────

const INT32_MIN = -2_147_483_648;
const INT32_MAX = 2_147_483_647;

function inferType(values: string[]): CsvInferredType {
  // Exclude blanks and common null-like tokens so they don't force everything to "text"
  const nonEmpty = values
    .filter((v) => v !== "" && v != null)
    .map((v) => v.trim())
    .filter((v) => v !== "" && !NULL_LIKE.has(v));
  if (nonEmpty.length === 0) return "text";
  if (nonEmpty.every((v) => /^-?\d+$/.test(normalizeNumeric(v)))) {
    // All whole numbers — pick INTEGER or BIGINT depending on range
    const fitsInt32 = nonEmpty.every((v) => {
      const n = Number(normalizeNumeric(v));
      return Number.isInteger(n) && n >= INT32_MIN && n <= INT32_MAX;
    });
    return fitsInt32 ? "integer" : "bigint";
  }
  if (nonEmpty.every((v) => /^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(normalizeNumeric(v)))) return "float";
  if (nonEmpty.every((v) => /^(true|false|yes|no|1|0)$/i.test(v))) return "boolean";
  if (nonEmpty.every((v) => isRecognisableTimestamp(v) && /[T ]\d{2}:\d{2}/.test(v))) return "timestamp";
  if (nonEmpty.every((v) => isRecognisableDate(v))) return "date";
  return "text";
}

function pgType(t: CsvInferredType): string {
  const map: Record<CsvInferredType, string> = {
    integer: "INTEGER", bigint: "BIGINT", float: "NUMERIC", boolean: "BOOLEAN",
    date: "DATE", timestamp: "TIMESTAMP", text: "TEXT",
  };
  return map[t];
}

// ─── row-level validation ────────────────────────────────────────────────────

/**
 * Returns true for any date string PostgreSQL is likely to accept.
 * Handles the most common formats without being needlessly strict.
 */
// Expand a 2-digit year to 4 digits using a standard century pivot:
// 00-49 → 2000-2049, 50-99 → 1950-1999
function expandYear(y: string): string {
  if (y.length === 4) return y;
  const n = parseInt(y, 10);
  return (n <= 49 ? 2000 + n : 1900 + n).toString();
}

function isRecognisableDate(s: string): boolean {
  // ISO 8601: YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return !isNaN(Date.parse(s));
  // DD-MM-YY(YY) with hyphens (numeric month, e.g. "19-06-2026", "19-06-26")
  // Checked before DD-Mon to avoid letter-month branch swallowing numeric months
  const ddMmYH = s.match(/^(\d{1,2})-(\d{1,2})-(\d{2,4})$/);
  if (ddMmYH) {
    const [, d, m, y] = ddMmYH;
    const yr = expandYear(y);
    return !isNaN(Date.parse(`${yr}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`));
  }
  // DD-Mon-YY(YY) / DD Mon YY(YY) / DD/Mon/YY(YY)  e.g. "13-Jun-26", "19-Jun-2026"
  const ddMonY = s.match(/^(\d{1,2})[-\s\/]([A-Za-z]{3,9})[-\s\/](\d{2,4})$/);
  if (ddMonY) {
    const [, d, mon, y] = ddMonY;
    const yr = expandYear(y);
    return !isNaN(Date.parse(`${mon} ${d} ${yr}`));
  }
  // Mon DD YYYY / Mon DD, YYYY  e.g. "Jun 19 2026", "June 19, 2026"
  if (/^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{2,4}$/.test(s)) {
    // Replace a 2-digit year at the end with the expanded version
    const expanded = s.replace(/(\d{2,4})$/, (_, y) => expandYear(y));
    return !isNaN(Date.parse(expanded));
  }
  // YYYY/MM/DD
  if (/^\d{4}\/\d{2}\/\d{2}$/.test(s)) return !isNaN(Date.parse(s.replace(/\//g, "-")));
  // DD/MM/YY(YY) or MM/DD/YY(YY) (ambiguous but accepted — PostgreSQL will validate further)
  const ddMmYSlash = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (ddMmYSlash) {
    const [, d, m, y] = ddMmYSlash;
    const yr = expandYear(y);
    return !isNaN(Date.parse(`${m}/${d}/${yr}`));
  }
  // DD.MM.YY(YY)
  const ddMmYDot = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/);
  if (ddMmYDot) {
    const [, d, m, y] = ddMmYDot;
    const yr = expandYear(y);
    return !isNaN(Date.parse(`${yr}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`));
  }
  return false;
}

function isRecognisableTimestamp(s: string): boolean {
  // Already a recognisable date → valid as timestamp too
  if (isRecognisableDate(s)) return true;
  // ISO 8601 with time
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(s)) return !isNaN(Date.parse(s));
  // Anything else Date.parse handles (RFC 2822, etc.)
  return !isNaN(Date.parse(s));
}

function validateValue(value: string | undefined, type: CsvInferredType, nullValues: string[] = []): string | null {
  if (value === "" || value == null) return null;
  const v = value.trim();
  if (nullValues.includes(v)) return null; // explicit null substitute — skip type check
  switch (type) {
    case "integer": {
      const norm = normalizeNumeric(v);
      if (!/^-?\d+$/.test(norm))
        return `"${v}" cannot be cast to INTEGER — must be a whole number`;
      const n = Number(norm);
      if (n < INT32_MIN || n > INT32_MAX)
        return `"${v}" is out of range for INTEGER (max ±2 147 483 647) — use BIGINT`;
      break;
    }
    case "bigint":
      if (!/^-?\d+$/.test(normalizeNumeric(v)))
        return `"${v}" cannot be cast to BIGINT — must be a whole number`;
      break;
    case "float":
      if (isNaN(Number(normalizeNumeric(v))))
        return `"${v}" cannot be cast to NUMERIC — must be a number`;
      break;
    case "boolean":
      if (!/^(true|false|yes|no|1|0)$/i.test(v))
        return `"${v}" cannot be cast to BOOLEAN — accepted: true/false/yes/no/1/0`;
      break;
    case "date":
      if (!isRecognisableDate(v))
        return `"${v}" is not a recognisable date — supported formats: YYYY-MM-DD, DD-MM-YYYY, DD-MM-YY, DD-Mon-YYYY, DD-Mon-YY, DD/MM/YYYY, MM/DD/YYYY, DD.MM.YYYY`;
      break;
    case "timestamp":
      if (!isRecognisableTimestamp(v))
        return `"${v}" is not a recognisable timestamp`;
      break;
  }
  return null;
}

function suggestFix(_issue: string, type: CsvInferredType): string {
  if (type === "date" || type === "timestamp")
    return `If the format is unusual, change this column type to "text" to import as-is and cast it in SQL later`;
  if (type === "text") return "";
  return `Change the column type to "text" to import as-is`;
}

// ─── public exports ──────────────────────────────────────────────────────────

export function parseCsvForPreview(csvContent: string): CsvColumnPreview[] {
  const records = parse(stripBom(csvContent), PARSE_OPTS) as Record<string, string>[];
  if (records.length === 0) throw new Error("CSV file is empty or has no data rows");
  const columns = Object.keys(records[0]);
  return columns.map((col) => ({
    original_name: col,
    inferred_type: inferType(records.map((r) => r[col] ?? "")),
    sample_values: records.slice(0, 5).map((r) => r[col] ?? ""),
  }));
}

export interface RowIssue {
  row: number;
  values: Record<string, string>;
  problems: Array<{ column: string; value: string; issue: string; fix: string }>;
}

export interface ValidationResult {
  total_rows: number;
  valid_count: number;
  invalid_count: number;
  issues: RowIssue[];
  truncated: boolean;
}

export function validateCsvRows(csvContent: string, columns: CsvColumnMapping[]): ValidationResult {
  const records = parse(stripBom(csvContent), PARSE_OPTS) as Record<string, string>[];
  const included = columns.filter((c) => c.include);
  const issues: RowIssue[] = [];
  let invalid_count = 0;

  for (const [idx, record] of records.entries()) {
    const problems: RowIssue["problems"] = [];
    for (const col of included) {
      const val = record[col.original_name];
      const issue = validateValue(val, col.type, col.null_values ?? []);
      if (issue) {
        problems.push({
          column: col.original_name,
          value: (val ?? "").trim(),
          issue,
          fix: suggestFix(issue, col.type),
        });
      }
    }
    if (problems.length > 0) {
      invalid_count++;
      // Collect full details for only the first MAX_ISSUES_RETURNED bad rows
      if (issues.length < MAX_ISSUES_RETURNED) {
        issues.push({ row: idx + 2, values: record, problems });
      }
    }
  }

  return {
    total_rows: records.length,
    valid_count: records.length - invalid_count,
    invalid_count,
    issues,
    truncated: invalid_count > MAX_ISSUES_RETURNED,
  };
}

export interface ImportResult {
  rows_inserted: number;
  rows_skipped: number;
  rows_duplicate: number;
  skipped_details: Array<{ row: number; error: string }>;
}

type ProgressCallback = (processed: number, total: number, inserted: number, skipped: number) => void;

// Max rows per batched INSERT. Capped dynamically so we never exceed PG's 65535-param limit.
const MAX_BATCH_ROWS = 500;

// PostgreSQL silently truncates identifiers longer than 63 bytes.
// We do it explicitly here so collisions are visible rather than silent.
function pgId(name: string): string {
  const bytes = Buffer.from(name, "utf8");
  return bytes.length > 63 ? bytes.slice(0, 63).toString("utf8") : name;
}

export async function importCsv(
  csvContent: string,
  columns: CsvColumnMapping[],
  target: CsvImportTarget,
  onError: "stop" | "skip" = "stop",
  onProgress?: ProgressCallback
): Promise<ImportResult> {
  const records = parse(stripBom(csvContent), PARSE_OPTS) as Record<string, string>[];
  const total = records.length;
  const included = columns.filter((c) => c.include);
  const pool = getPool();

  onProgress?.(0, total, 0, 0);

  if (target.action === "create") {
    const pkCols = included.filter((c) => c.is_primary_key).map((c) => pgId(c.target_name));
    const colDefs = included.map((c) => `"${pgId(c.target_name)}" ${pgType(c.type)}`).join(", ");
    const pk = pkCols.length ? `, PRIMARY KEY (${pkCols.map((c) => `"${c}"`).join(", ")})` : "";
    await pool.query(`CREATE TABLE "${pgId(target.table_name)}" (${colDefs}${pk})`);
  }

  // Clamp batch size so total params never exceed PG's 65535 limit
  const ncols = included.length || 1;
  const batchSize = Math.min(MAX_BATCH_ROWS, Math.floor(65000 / ncols));

  const targetCols = included.map((c) => {
    const mapped = target.action === "insert" && target.column_mapping?.[c.original_name]
      ? target.column_mapping[c.original_name]
      : c.target_name;
    return pgId(mapped);
  });
  const colList = targetCols.map((c) => `"${c}"`).join(", ");

  function rowVals(record: Record<string, string>): (string | null)[] {
    return included.map((c) => {
      const v = record[c.original_name];
      if (v === "" || v == null) return null;
      const trimmed = v.trim();
      if ((c.null_values ?? []).includes(trimmed)) return null;
      if (c.type === "integer" || c.type === "bigint" || c.type === "float") return normalizeNumeric(trimmed);
      return trimmed;
    });
  }

  // Use ON CONFLICT DO NOTHING when inserting into an existing table so duplicate
  // rows are silently skipped rather than throwing a constraint error.
  const useConflictSkip = target.action === "insert";

  function batchInsertSql(rowCount: number): string {
    const rows = Array.from({ length: rowCount }, (_, r) =>
      `(${included.map((_, c) => `$${r * ncols + c + 1}`).join(", ")})`
    );
    const conflict = useConflictSkip ? " ON CONFLICT DO NOTHING" : "";
    return `INSERT INTO "${pgId(target.table_name)}" (${colList}) VALUES ${rows.join(", ")}${conflict}`;
  }

  const client = await pool.connect();
  const skippedDetails: ImportResult["skipped_details"] = [];
  let rowsInserted = 0;
  let rowsDuplicate = 0;

  try {
    await client.query("BEGIN");

    for (let start = 0; start < total; start += batchSize) {
      const batch = records.slice(start, start + batchSize);
      const allVals = batch.flatMap(rowVals);

      if (onError === "stop") {
        // Single multi-row INSERT — no savepoints needed
        const result = await client.query(batchInsertSql(batch.length), allVals);
        const inserted = result.rowCount ?? 0;
        rowsInserted += inserted;
        rowsDuplicate += batch.length - inserted;
      } else {
        // Try batch first; on failure fall back to row-by-row for this batch only
        try {
          await client.query("SAVEPOINT sp_batch");
          const result = await client.query(batchInsertSql(batch.length), allVals);
          await client.query("RELEASE SAVEPOINT sp_batch");
          const inserted = result.rowCount ?? 0;
          rowsInserted += inserted;
          rowsDuplicate += batch.length - inserted;
        } catch {
          await client.query("ROLLBACK TO SAVEPOINT sp_batch");
          for (const [i, record] of batch.entries()) {
            const vals = rowVals(record);
            const conflict = useConflictSkip ? " ON CONFLICT DO NOTHING" : "";
            const singleSql = `INSERT INTO "${pgId(target.table_name)}" (${colList}) VALUES (${vals.map((_, j) => `$${j + 1}`).join(", ")})${conflict}`;
            try {
              await client.query("SAVEPOINT sp_row");
              const result = await client.query(singleSql, vals);
              await client.query("RELEASE SAVEPOINT sp_row");
              const inserted = result.rowCount ?? 0;
              rowsInserted += inserted;
              rowsDuplicate += 1 - inserted;
            } catch (rowErr) {
              await client.query("ROLLBACK TO SAVEPOINT sp_row");
              skippedDetails.push({ row: start + i + 2, error: (rowErr as Error).message });
            }
          }
        }
      }

      onProgress?.(Math.min(start + batchSize, total), total, rowsInserted, skippedDetails.length);
    }

    await client.query("COMMIT");
    return { rows_inserted: rowsInserted, rows_skipped: skippedDetails.length, rows_duplicate: rowsDuplicate, skipped_details: skippedDetails };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
