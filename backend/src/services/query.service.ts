import { getPool } from "../lib/db";
import { NODE_ENV } from "../config/app-config";
import { QueryResult } from "../types";

const MAX_ROWS = 1000;

export async function executeQuery(sql: string): Promise<QueryResult> {
  const pool = getPool();
  if (NODE_ENV === "development") {
    console.log("[SQL] executeQuery:", sql.trim().substring(0, 200));
  }
  const start = Date.now();
  const result = await pool.query(sql);
  const execution_time_ms = Date.now() - start;

  const allRows = (result.rows ?? []) as Record<string, unknown>[];
  const truncated = allRows.length > MAX_ROWS;
  const rows = allRows.slice(0, MAX_ROWS);
  const columns = (result.fields ?? []).map((f) => f.name);

  return { rows, columns, row_count: rows.length, execution_time_ms, truncated };
}
