import { Pool, QueryResult } from "pg";
import { NODE_ENV } from "../config/app-config";

let pool: Pool | null = null;

export function isConnected(): boolean {
  return pool !== null;
}

export function getPool(): Pool {
  if (!pool) throw new Error("No active database connection");
  return pool;
}

export async function connect(connectionString: string): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
  const newPool = new Pool({ connectionString, connectionTimeoutMillis: 5000 });
  const client = await newPool.connect();
  client.release();
  pool = newPool;
}

export async function disconnect(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

export async function query<T extends Record<string, unknown>>(
  sql: string,
  params?: unknown[]
): Promise<T[]> {
  const p = getPool();
  if (NODE_ENV === "development") {
    console.log("[SQL]", sql.trim().substring(0, 200), params ?? []);
  }
  const result: QueryResult<T> = await p.query(sql, params);
  return result.rows;
}
