import { query, getPool } from "../lib/db";

export async function getTableRows(
  tableName: string,
  page: number,
  pageSize: number,
  schema = "public"
): Promise<{ rows: Record<string, unknown>[]; total: number }> {
  const offset = (page - 1) * pageSize;
  const rows = await query<Record<string, unknown>>(
    `SELECT * FROM "${schema}"."${tableName}" LIMIT $1 OFFSET $2`,
    [pageSize, offset]
  );
  const countRows = await query<{ count: string }>(
    `SELECT COUNT(*) AS count FROM "${schema}"."${tableName}"`
  );
  return { rows, total: parseInt(countRows[0].count, 10) };
}

export async function insertRow(
  tableName: string,
  data: Record<string, unknown>,
  schema = "public"
): Promise<Record<string, unknown>> {
  const cols = Object.keys(data);
  const vals = Object.values(data);
  const colList = cols.map((c) => `"${c}"`).join(", ");
  const placeholders = cols.map((_, i) => `$${i + 1}`).join(", ");
  const rows = await query<Record<string, unknown>>(
    `INSERT INTO "${schema}"."${tableName}" (${colList}) VALUES (${placeholders}) RETURNING *`,
    vals
  );
  return rows[0];
}

export async function updateRow(
  tableName: string,
  primaryKey: Record<string, unknown>,
  data: Record<string, unknown>,
  schema = "public"
): Promise<Record<string, unknown>> {
  const setCols = Object.keys(data);
  const pkCols = Object.keys(primaryKey);
  let idx = 1;
  const setClause = setCols.map((c) => `"${c}" = $${idx++}`).join(", ");
  const whereClause = pkCols.map((c) => `"${c}" = $${idx++}`).join(" AND ");
  const params = [...Object.values(data), ...Object.values(primaryKey)];
  const rows = await query<Record<string, unknown>>(
    `UPDATE "${schema}"."${tableName}" SET ${setClause} WHERE ${whereClause} RETURNING *`,
    params
  );
  return rows[0];
}

export async function deleteRow(
  tableName: string,
  primaryKey: Record<string, unknown>,
  schema = "public"
): Promise<void> {
  const pkCols = Object.keys(primaryKey);
  let idx = 1;
  const whereClause = pkCols.map((c) => `"${c}" = $${idx++}`).join(" AND ");
  await query(
    `DELETE FROM "${schema}"."${tableName}" WHERE ${whereClause}`,
    Object.values(primaryKey)
  );
}
