import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { isConnected, getPool } from "../lib/db";
import * as schemaService from "../services/schema.service";
import * as tableService from "../services/table.service";
import * as queryService from "../services/query.service";
import * as csvService from "../services/csv.service";
import { CsvColumnMapping, CsvInferredType } from "../types";

const CSV_TYPE = z.enum(["text", "integer", "bigint", "float", "boolean", "date", "timestamp"]);

function requireConnection() {
  if (!isConnected()) throw new Error("No active database connection. Connect first.");
}

function json(data: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
}

export function createMcpServer(): McpServer {
  const server = new McpServer({ name: "db-studio", version: "1.0.0" });

  // ─── schema / query ────────────────────────────────────────────────────────

  server.tool("list_tables", "List all tables with row counts", {
    schema: z.string().optional().describe("Postgres schema name (default: public)"),
  }, async ({ schema }) => {
    requireConnection();
    return json(await schemaService.listTables(schema ?? "public"));
  });

  server.tool("describe_table", "Return columns and indexes for one or more tables", {
    table_names: z.array(z.string()).describe("Table names"),
    schema: z.string().optional().describe("Postgres schema name (default: public)"),
  }, async ({ table_names, schema }) => {
    requireConnection();
    const results = await Promise.all(
      table_names.map(async (name) => ({
        table_name: name,
        info: await schemaService.describeTable(name, schema ?? "public"),
      }))
    );
    return json(Object.fromEntries(results.map(({ table_name, info }) => [table_name, info])));
  });

  server.tool(
    "query",
    "Execute one or more SQL statements and return up to 1000 rows each. " +
    "Pass a single string for one query, or an array of strings to run multiple queries in parallel. " +
    "When an array is passed each result includes the original sql and a zero-based index.",
    {
      sql: z.union([z.string(), z.array(z.string())]).describe(
        "A single SQL statement or an array of SQL statements to run in parallel.",
      ),
    },
    async ({ sql }) => {
      requireConnection();
      if (typeof sql === "string") {
        return json(await queryService.executeQuery(sql));
      }
      const results = await Promise.all(
        sql.map(async (statement, index) => {
          try {
            const result = await queryService.executeQuery(statement);
            return { index, sql: statement, ...result };
          } catch (err) {
            return { index, sql: statement, error: (err as Error).message };
          }
        }),
      );
      return json(results);
    },
  );

  server.tool("execute_ddl", "Execute a DDL statement (CREATE, ALTER, DROP)", {
    sql: z.string().describe("DDL statement to execute"),
  }, async ({ sql }) => {
    requireConnection();
    await getPool().query(sql);
    return json({ success: true });
  });

  // ─── row operations ────────────────────────────────────────────────────────

  server.tool("insert_row", "Insert a single row into a table", {
    table_name: z.string(),
    data: z.record(z.string(), z.unknown()).describe("Column-value pairs to insert"),
    schema: z.string().optional(),
  }, async ({ table_name, data, schema }) => {
    requireConnection();
    return json(await tableService.insertRow(table_name, data as Record<string, unknown>, schema ?? "public"));
  });

  server.tool("update_row", "Update a row identified by its primary key", {
    table_name: z.string(),
    primary_key: z.record(z.string(), z.unknown()).describe("Primary key column(s) and value(s)"),
    data: z.record(z.string(), z.unknown()).describe("Columns and new values to set"),
    schema: z.string().optional(),
  }, async ({ table_name, primary_key, data, schema }) => {
    requireConnection();
    return json(await tableService.updateRow(
      table_name,
      primary_key as Record<string, unknown>,
      data as Record<string, unknown>,
      schema ?? "public",
    ));
  });

  server.tool("delete_row", "Delete a row identified by its primary key", {
    table_name: z.string(),
    primary_key: z.record(z.string(), z.unknown()).describe("Primary key column(s) and value(s)"),
    schema: z.string().optional(),
  }, async ({ table_name, primary_key, schema }) => {
    requireConnection();
    await tableService.deleteRow(table_name, primary_key as Record<string, unknown>, schema ?? "public");
    return json({ deleted: true });
  });

  // ─── CSV tools ─────────────────────────────────────────────────────────────

  server.tool(
    "preview_csv",
    "Parse a CSV string and return every column's name, auto-inferred type, and up to 5 sample values. " +
    "Run this first to understand the structure of your CSV before importing. " +
    "Inferred types: text, integer, bigint (>2 147 483 647), float, boolean, date, timestamp. " +
    "Columns whose values are all null-like strings (N/A, -, NULL, etc.) are inferred as text.",
    {
      csv_content: z.string().describe("Full CSV content as a string"),
    },
    async ({ csv_content }) => {
      const preview = csvService.parseCsvForPreview(csv_content);
      return json(preview);
    },
  );

  server.tool(
    "validate_csv",
    "Validate every row in a CSV against column types and return a summary of issues before importing. " +
    "Returns: total_rows, valid_count, invalid_count, and per-row problem details (up to 200 rows). " +
    "Use null_values to mark strings that should be treated as NULL so they don't count as type errors. " +
    "Run after preview_csv and before import_csv to catch problems early.",
    {
      csv_content: z.string().describe("Full CSV content as a string"),
      column_types: z.record(z.string(), CSV_TYPE).optional().describe(
        "Override auto-inferred types for specific columns. Key = CSV column name, value = type. " +
        "Example: { 'amount': 'bigint', 'joined_on': 'date' }",
      ),
      null_values: z.array(z.string()).optional().describe(
        "Strings treated as NULL in every column (e.g. ['N/A', 'NA', '-', 'NULL', 'none']). " +
        "Rows whose 'bad' values are in this list will pass validation.",
      ),
      exclude_columns: z.array(z.string()).optional().describe(
        "CSV column names to exclude from validation.",
      ),
    },
    async ({ csv_content, column_types, null_values, exclude_columns }) => {
      const preview = csvService.parseCsvForPreview(csv_content);
      const excludeSet = new Set(exclude_columns ?? []);
      const columns: CsvColumnMapping[] = preview
        .filter((c) => !excludeSet.has(c.original_name))
        .map((c) => ({
          original_name: c.original_name,
          target_name: c.original_name,
          type: ((column_types?.[c.original_name] ?? c.inferred_type) as CsvInferredType),
          include: true,
          null_values: null_values ?? [],
        }));
      return json(csvService.validateCsvRows(csv_content, columns));
    },
  );

  server.tool(
    "import_csv",
    "Import CSV data into a PostgreSQL table — full-featured, mirrors the UI experience.\n\n" +
    "Workflow:\n" +
    "  1. Call preview_csv to see inferred column types and sample values.\n" +
    "  2. Call validate_csv to check for type errors before committing.\n" +
    "  3. Call import_csv with any overrides needed.\n\n" +
    "Features:\n" +
    "  • Auto type inference: text / integer / bigint / float / boolean / date / timestamp\n" +
    "  • Bigint auto-detected when any value exceeds ±2 147 483 647\n" +
    "  • Comma-formatted numbers (1,00,000 / 1,234,567) normalised automatically\n" +
    "  • Date formats: YYYY-MM-DD, DD-MM-YYYY, DD-MM-YY, DD-Mon-YYYY, DD-Mon-YY,\n" +
    "                  DD/MM/YYYY, MM/DD/YYYY, DD.MM.YYYY and more\n" +
    "  • Null value substitution: treat 'N/A', '-', 'NULL' etc. as NULL\n" +
    "  • Duplicate rows silently skipped on insert (ON CONFLICT DO NOTHING)\n" +
    "  • on_error=skip: bad rows are skipped and reported; good rows still import\n" +
    "  • Column exclusion: omit columns you don't need\n" +
    "  • Primary key selection for new tables\n" +
    "  • Column name mapping for inserting into an existing table\n\n" +
    "Returns: rows_inserted, rows_skipped (errors), rows_duplicate, skipped_details.",
    {
      csv_content: z.string().describe("Full CSV content as a string"),

      table_name: z.string().describe("Target table name"),

      action: z.enum(["create", "insert"]).describe(
        "'create': create a new table whose columns match the CSV headers. " +
        "'insert': add rows to an existing table (duplicates are silently skipped).",
      ),

      column_types: z.record(z.string(), CSV_TYPE).optional().describe(
        "Override auto-inferred types for specific columns. Key = CSV column name. " +
        "Use 'bigint' for IDs or counts that exceed 2 147 483 647. " +
        "Use 'float' for decimal numbers. " +
        "Example: { 'shares': 'bigint', 'price': 'float', 'dob': 'date' }",
      ),

      exclude_columns: z.array(z.string()).optional().describe(
        "CSV column names to skip entirely — they will not be imported.",
      ),

      null_values: z.array(z.string()).optional().describe(
        "Strings that should be inserted as NULL instead of their literal value. " +
        "Applied to every column. Common values: ['N/A', 'NA', 'n/a', '-', 'NULL', 'null', 'none', '?', '#N/A']. " +
        "Add these when validate_csv reports type errors caused by placeholder strings.",
      ),

      column_mapping: z.record(z.string(), z.string()).optional().describe(
        "For 'insert' action only: map CSV column names to table column names. " +
        "Omit to match by exact name. " +
        "Example: { 'Date of Birth': 'dob', 'Emp ID': 'employee_id' }",
      ),

      primary_key_columns: z.array(z.string()).optional().describe(
        "For 'create' action only: CSV column names to designate as the PRIMARY KEY.",
      ),

      on_error: z.enum(["stop", "skip"]).optional().describe(
        "'skip' (default): rows that fail a database constraint are skipped and reported in skipped_details; " +
        "the rest of the import continues. " +
        "'stop': the entire import is rolled back on the first error.",
      ),
    },
    async ({
      csv_content, table_name, action,
      column_types, exclude_columns, null_values,
      column_mapping, primary_key_columns, on_error,
    }) => {
      requireConnection();

      const preview = csvService.parseCsvForPreview(csv_content);
      const excludeSet = new Set(exclude_columns ?? []);
      const pkSet = new Set(primary_key_columns ?? []);

      const columns: CsvColumnMapping[] = preview
        .filter((c) => !excludeSet.has(c.original_name))
        .map((c) => ({
          original_name: c.original_name,
          target_name: c.original_name,
          type: ((column_types?.[c.original_name] ?? c.inferred_type) as CsvInferredType),
          include: true,
          is_primary_key: pkSet.has(c.original_name),
          null_values: null_values ?? [],
        }));

      const result = await csvService.importCsv(
        csv_content,
        columns,
        { action, table_name, column_mapping },
        on_error ?? "skip",
      );

      return json({
        ...result,
        summary: `Inserted ${result.rows_inserted} row(s).` +
          (result.rows_duplicate > 0 ? ` ${result.rows_duplicate} duplicate(s) skipped.` : "") +
          (result.rows_skipped > 0 ? ` ${result.rows_skipped} row(s) skipped due to errors.` : ""),
      });
    },
  );

  return server;
}
