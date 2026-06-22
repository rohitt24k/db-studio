import { query } from "../lib/db";
import { ColumnInfo, IndexInfo, TableInfo } from "../types";

export async function listTables(schema = "public"): Promise<TableInfo[]> {
  const tables = await query<{ table_name: string }>(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = $1 AND table_type = 'BASE TABLE'
     ORDER BY table_name`,
    [schema]
  );

  const result: TableInfo[] = [];
  for (const t of tables) {
    const rows = await query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM "${schema}"."${t.table_name}"`
    );
    result.push({ table_name: t.table_name, row_count: parseInt(rows[0].count, 10) });
  }
  return result;
}

export async function describeTable(
  tableName: string,
  schema = "public"
): Promise<{ columns: ColumnInfo[]; indexes: IndexInfo[] }> {
  const colRows = await query<{
    column_name: string;
    data_type: string;
    is_nullable: string;
    column_default: string | null;
    is_primary_key: boolean;
  }>(
    `SELECT
       c.column_name,
       c.data_type,
       c.is_nullable,
       c.column_default,
       COALESCE(
         bool_or(tc.constraint_type = 'PRIMARY KEY'),
         false
       ) AS is_primary_key
     FROM information_schema.columns c
     LEFT JOIN information_schema.key_column_usage kcu
       ON kcu.table_schema = c.table_schema
       AND kcu.table_name = c.table_name
       AND kcu.column_name = c.column_name
     LEFT JOIN information_schema.table_constraints tc
       ON tc.constraint_name = kcu.constraint_name
       AND tc.table_schema = kcu.table_schema
     WHERE c.table_name = $1 AND c.table_schema = $2
     GROUP BY c.column_name, c.data_type, c.is_nullable, c.column_default, c.ordinal_position
     ORDER BY c.ordinal_position`,
    [tableName, schema]
  );

  const fkRows = await query<{
    column_name: string;
    foreign_table: string;
    foreign_column: string;
  }>(
    `SELECT
       kcu.column_name,
       ccu.table_name AS foreign_table,
       ccu.column_name AS foreign_column
     FROM information_schema.key_column_usage kcu
     JOIN information_schema.table_constraints tc
       ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
     JOIN information_schema.constraint_column_usage ccu
       ON ccu.constraint_name = tc.constraint_name
     WHERE tc.constraint_type = 'FOREIGN KEY'
       AND kcu.table_name = $1 AND kcu.table_schema = $2`,
    [tableName, schema]
  );

  const fkMap = new Map(fkRows.map((r) => [r.column_name, { foreign_table: r.foreign_table, foreign_column: r.foreign_column }]));

  const columns: ColumnInfo[] = colRows.map((c) => ({
    column_name: c.column_name,
    data_type: c.data_type,
    is_nullable: c.is_nullable === "YES",
    column_default: c.column_default,
    is_primary_key: c.is_primary_key,
    ...(fkMap.has(c.column_name) ? { foreign_key: fkMap.get(c.column_name) } : {}),
  }));

  const idxRows = await query<{
    index_name: string;
    column_name: string;
    is_unique: boolean;
  }>(
    `SELECT
       i.relname AS index_name,
       a.attname AS column_name,
       ix.indisunique AS is_unique
     FROM pg_class t
     JOIN pg_index ix ON t.oid = ix.indrelid
     JOIN pg_class i ON i.oid = ix.indexrelid
     JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(ix.indkey)
     JOIN pg_namespace n ON n.oid = t.relnamespace
     WHERE t.relname = $1 AND n.nspname = $2
     ORDER BY i.relname`,
    [tableName, schema]
  );

  const indexMap = new Map<string, IndexInfo>();
  for (const r of idxRows) {
    if (!indexMap.has(r.index_name)) {
      indexMap.set(r.index_name, { index_name: r.index_name, columns: [], is_unique: r.is_unique });
    }
    indexMap.get(r.index_name)!.columns.push(r.column_name);
  }

  return { columns, indexes: Array.from(indexMap.values()) };
}
