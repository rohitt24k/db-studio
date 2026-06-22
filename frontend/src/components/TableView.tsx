import { useEffect, useState, useCallback } from "react";
import { tableApi, schemaApi } from "@/api";
import type { ColumnInfo } from "@/types";
import { Loader2, Plus, Trash2, ChevronLeft, ChevronRight, Check, X, Upload } from "lucide-react";
import TableCsvImporter from "./TableCsvImporter";

interface Props {
  tableName: string;
}

type Row = Record<string, unknown>;
type EditState = { rowIdx: number; col: string; value: string } | null;
type NewRow = Record<string, string>;

export default function TableView({ tableName }: Props) {
  const [rows, setRows] = useState<Row[]>([]);
  const [columns, setColumns] = useState<ColumnInfo[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 50;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<EditState>(null);
  const [addingRow, setAddingRow] = useState(false);
  const [newRow, setNewRow] = useState<NewRow>({});
  const [saving, setSaving] = useState(false);
  const [showCsvImport, setShowCsvImport] = useState(false);

  const pkColumns = columns.filter((c) => c.is_primary_key).map((c) => c.column_name);

  const getPk = useCallback(
    (row: Row): Record<string, unknown> => {
      const pk: Record<string, unknown> = {};
      for (const col of pkColumns) pk[col] = row[col];
      return pk;
    },
    [pkColumns]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rowsRes, schemaRes] = await Promise.all([
        tableApi.getRows(tableName, page, pageSize),
        schemaApi.describeTable(tableName),
      ]);
      setRows(rowsRes.data.data?.rows ?? []);
      setTotal(rowsRes.data.data?.total ?? 0);
      setColumns(schemaRes.data.data?.columns ?? []);
    } catch {
      setError("Failed to load table data");
    } finally {
      setLoading(false);
    }
  }, [tableName, page]);

  useEffect(() => { setPage(1); }, [tableName]);
  useEffect(() => { load(); }, [load]);

  const commitEdit = async () => {
    if (!editing) return;
    const row = rows[editing.rowIdx];
    if (String(row[editing.col]) === editing.value) { setEditing(null); return; }
    setSaving(true);
    try {
      const updated = await tableApi.updateRow(tableName, getPk(row), { [editing.col]: editing.value || null });
      setRows((prev) => prev.map((r, i) => i === editing.rowIdx ? (updated.data.data ?? r) : r));
    } catch (e: unknown) {
      alert((e as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Update failed");
    } finally {
      setSaving(false);
      setEditing(null);
    }
  };

  const handleDelete = async (row: Row) => {
    if (!confirm("Delete this row?")) return;
    try {
      await tableApi.deleteRow(tableName, getPk(row));
      setRows((prev) => prev.filter((r) => r !== row));
      setTotal((t) => t - 1);
    } catch (e: unknown) {
      alert((e as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Delete failed");
    }
  };

  const handleInsert = async () => {
    setSaving(true);
    try {
      const data: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(newRow)) { if (v !== "") data[k] = v; }
      const res = await tableApi.insertRow(tableName, data);
      if (res.data.data) setRows((prev) => [res.data.data!, ...prev]);
      setTotal((t) => t + 1);
      setAddingRow(false);
      setNewRow({});
    } catch (e: unknown) {
      alert((e as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Insert failed");
    } finally {
      setSaving(false);
    }
  };

  const totalPages = Math.ceil(total / pageSize);
  const colNames = columns.length > 0 ? columns.map((c) => c.column_name) : rows.length > 0 ? Object.keys(rows[0]) : [];

  if (loading && rows.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3 border-b flex-shrink-0">
        <h2 className="font-semibold text-sm">{tableName}</h2>
        <span className="text-xs text-muted-foreground">{total.toLocaleString()} rows</span>
        {loading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setShowCsvImport(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-lg hover:bg-muted transition-colors"
          >
            <Upload className="w-3.5 h-3.5" /> Import CSV
          </button>
          <button
            onClick={() => { setAddingRow(true); setNewRow({}); }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-lg hover:bg-muted transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Row
          </button>
        </div>
      </div>

      {error && <div className="px-4 py-2 text-sm text-destructive bg-destructive/10 border-b">{error}</div>}

      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm border-collapse">
          <thead className="sticky top-0 bg-muted/80 backdrop-blur-sm z-10">
            <tr>
              {colNames.map((col) => {
                const colInfo = columns.find((c) => c.column_name === col);
                return (
                  <th key={col} className="px-3 py-2 text-left font-medium text-muted-foreground border-b whitespace-nowrap">
                    <span className="flex items-center gap-1.5">
                      {col}
                      {colInfo?.is_primary_key && <span className="text-[10px] bg-primary/10 text-primary px-1 rounded">PK</span>}
                    </span>
                  </th>
                );
              })}
              <th className="w-10 border-b" />
            </tr>
          </thead>
          <tbody>
            {addingRow && (
              <tr className="bg-primary/5">
                {colNames.map((col) => (
                  <td key={col} className="px-1 py-1 border-b">
                    <input
                      className="w-full px-2 py-1 text-xs border rounded bg-background focus:outline-none focus:ring-1 focus:ring-ring min-w-[80px]"
                      placeholder={col}
                      value={newRow[col] ?? ""}
                      onChange={(e) => setNewRow((r) => ({ ...r, [col]: e.target.value }))}
                    />
                  </td>
                ))}
                <td className="px-2 py-1 border-b">
                  <div className="flex gap-1">
                    <button onClick={handleInsert} disabled={saving} className="p-1 text-green-600 hover:bg-green-50 rounded">
                      {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    </button>
                    <button onClick={() => setAddingRow(false)} className="p-1 text-muted-foreground hover:bg-muted rounded">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            )}
            {rows.map((row, rowIdx) => (
              <tr key={rowIdx} className="hover:bg-muted/30 group">
                {colNames.map((col) => {
                  const isEditing = editing?.rowIdx === rowIdx && editing.col === col;
                  const cellVal = row[col];
                  const display = cellVal == null ? "" : String(cellVal);
                  return (
                    <td
                      key={col}
                      className="px-3 py-1.5 border-b max-w-[200px] truncate cursor-pointer"
                      onClick={() => {
                        if (!isEditing) setEditing({ rowIdx, col, value: display });
                      }}
                    >
                      {isEditing ? (
                        <input
                          autoFocus
                          className="w-full px-1 py-0.5 text-xs border rounded bg-background focus:outline-none focus:ring-1 focus:ring-ring min-w-[80px]"
                          value={editing.value}
                          onChange={(e) => setEditing((s) => s ? { ...s, value: e.target.value } : null)}
                          onBlur={commitEdit}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitEdit();
                            if (e.key === "Escape") setEditing(null);
                          }}
                        />
                      ) : (
                        <span className={`${cellVal == null ? "text-muted-foreground italic" : ""}`}>
                          {cellVal == null ? "null" : display}
                        </span>
                      )}
                    </td>
                  );
                })}
                <td className="px-2 py-1.5 border-b">
                  <button
                    onClick={() => handleDelete(row)}
                    className="p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-3 px-4 py-2 border-t flex-shrink-0">
        <span className="text-xs text-muted-foreground">
          Page {page} of {Math.max(1, totalPages)} &bull; {total.toLocaleString()} total rows
        </span>
        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="p-1.5 rounded hover:bg-muted disabled:opacity-40 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="p-1.5 rounded hover:bg-muted disabled:opacity-40 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showCsvImport && columns.length > 0 && (
        <TableCsvImporter
          tableName={tableName}
          columns={columns}
          onClose={() => setShowCsvImport(false)}
          onSuccess={load}
        />
      )}
    </div>
  );
}
