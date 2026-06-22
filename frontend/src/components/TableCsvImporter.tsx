import { useState, useCallback, useEffect, useRef } from "react";
import { csvApi } from "@/api";
import type {
  ColumnInfo,
  CsvColumnMapping,
  CsvImportResult,
  CsvInferredType,
  CsvRowIssue,
  CsvValidationResult,
  ImportTask,
  TaskProgress,
} from "@/types";
import {
  Upload, Loader2, CheckCircle2, AlertCircle, AlertTriangle,
  ChevronDown, ChevronRight, X, Info, Zap, Plus,
} from "lucide-react";

function pgTypeToCsvType(dataType: string): CsvInferredType {
  const t = dataType.toLowerCase();
  if (t === "bigint" || t === "int8" || t === "bigserial") return "bigint";
  if (t.includes("int")) return "integer";
  if (t.includes("float") || t.includes("numeric") || t.includes("decimal") || t.includes("real") || t.includes("double")) return "float";
  if (t.includes("bool")) return "boolean";
  if (t.includes("timestamp") || t.includes("time")) return "timestamp";
  if (t.includes("date")) return "date";
  return "text";
}

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function autoMatch(csvName: string, tableColumns: ColumnInfo[]): string {
  const lower = normalize(csvName);
  return tableColumns.find((c) => normalize(c.column_name) === lower)?.column_name ?? "";
}

const COMMON_NULL_VALUES = ["-", "N/A", "n/a", "NA", "NULL", "null", "#N/A", "none", "None", "?"];
const POLL_INTERVAL_MS = 1500;

type Step = "upload" | "mapping" | "validating" | "validated" | "importing" | "done";

interface ColAssignment {
  csvName: string;
  tableCol: string;
  include: boolean;
}

interface Props {
  tableName: string;
  columns: ColumnInfo[];
  onClose: () => void;
  onSuccess: () => void;
}

// ─── sub-components ────────────────────────────────────────────────────────────

function NullChip({ value, onRemove }: { value: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted border text-xs font-mono">
      {value}
      <button onClick={onRemove} className="text-muted-foreground hover:text-foreground">
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}

function ValidationBadge({ count, label, color }: { count: number; label: string; color: string }) {
  return (
    <div className={`flex flex-col items-center px-4 py-2 rounded-lg border ${color}`}>
      <span className="text-xl font-bold">{count.toLocaleString()}</span>
      <span className="text-xs">{label}</span>
    </div>
  );
}

function IssueRow({ issue, expanded, onToggle }: { issue: CsvRowIssue; expanded: boolean; onToggle: () => void }) {
  return (
    <div className="border rounded-lg overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-2 px-3 py-2 bg-amber-50 hover:bg-amber-100 transition-colors text-left"
      >
        {expanded
          ? <ChevronDown className="w-4 h-4 flex-shrink-0 text-amber-600" />
          : <ChevronRight className="w-4 h-4 flex-shrink-0 text-amber-600" />}
        <span className="text-sm font-medium text-amber-800">Row {issue.row}</span>
        <span className="text-xs text-amber-600 ml-1">
          {issue.problems.length} {issue.problems.length === 1 ? "problem" : "problems"}
        </span>
      </button>
      {expanded && (
        <div className="divide-y border-t">
          {issue.problems.map((p, i) => (
            <div key={i} className="px-4 py-2.5 bg-white">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-sm">
                    <span className="font-mono font-medium">{p.column}</span>
                    {" — "}
                    <span className="text-muted-foreground">{p.issue}</span>
                  </p>
                  {p.fix && (
                    <p className="mt-1 text-xs text-blue-600 flex items-center gap-1">
                      <Info className="w-3 h-3 flex-shrink-0" />{p.fix}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ProgressBar({ progress }: { progress: TaskProgress }) {
  const pct = progress.total > 0 ? Math.round((progress.processed / progress.total) * 100) : 0;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          Importing rows…
        </span>
        <span>{pct}%</span>
      </div>
      <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
        <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex gap-4 text-xs text-muted-foreground">
        <span>{progress.processed.toLocaleString()} / {progress.total.toLocaleString()} processed</span>
        <span className="text-green-600">{progress.inserted.toLocaleString()} inserted</span>
        {progress.skipped > 0 && (
          <span className="text-amber-600">{progress.skipped.toLocaleString()} skipped</span>
        )}
      </div>
    </div>
  );
}

// ─── main component ────────────────────────────────────────────────────────────

export default function TableCsvImporter({ tableName, columns, onClose, onSuccess }: Props) {
  const [step, setStep] = useState<Step>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [csvText, setCsvText] = useState("");
  const [assignments, setAssignments] = useState<ColAssignment[]>([]);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [nullValues, setNullValues] = useState<string[]>([]);
  const [nullInput, setNullInput] = useState("");

  const [validation, setValidation] = useState<CsvValidationResult | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  const [taskId, setTaskId] = useState<string | null>(null);
  const [taskProgress, setTaskProgress] = useState<TaskProgress>({ total: 0, processed: 0, inserted: 0, skipped: 0 });
  const [importResult, setImportResult] = useState<CsvImportResult | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── polling ──────────────────────────────────────────────────────────────

  const stopPolling = useCallback(() => {
    if (pollRef.current !== null) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (step !== "importing" || !taskId) return;

    pollRef.current = setInterval(async () => {
      try {
        const res = await csvApi.getImportStatus(taskId);
        const task: ImportTask | undefined = res.data.data;
        if (!task) return;
        setTaskProgress(task.progress);
        if (task.status === "completed") {
          stopPolling();
          setImportResult(task.result ?? null);
          setTaskId(null);
          setStep("done");
        } else if (task.status === "failed") {
          stopPolling();
          setError(task.error ?? "Import failed");
          setTaskId(null);
          setStep("validated");
        }
      } catch {
        // transient error — keep polling
      }
    }, POLL_INTERVAL_MS);

    return stopPolling;
  }, [step, taskId, stopPolling]);

  // ── null helpers ─────────────────────────────────────────────────────────

  const addNullValue = useCallback((val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    setNullValues((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setNullInput("");
    setValidation(null);
  }, []);

  const removeNullValue = useCallback((val: string) => {
    setNullValues((prev) => prev.filter((v) => v !== val));
    setValidation(null);
  }, []);

  // ── build CsvColumnMapping[] ─────────────────────────────────────────────

  const buildMappings = useCallback((): CsvColumnMapping[] => {
    return assignments
      .filter((a) => a.include && a.tableCol)
      .map((a) => {
        const colInfo = columns.find((c) => c.column_name === a.tableCol);
        return {
          original_name: a.csvName,
          target_name: a.tableCol,
          type: colInfo ? pgTypeToCsvType(colInfo.data_type) : "text",
          include: true,
          null_values: nullValues,
        };
      });
  }, [assignments, columns, nullValues]);

  // ── upload & parse ────────────────────────────────────────────────────────

  const processFile = useCallback(async (f: File) => {
    setFile(f);
    setError(null);
    setValidation(null);
    setImportResult(null);
    setStep("upload");
    try {
      const [text, previewRes] = await Promise.all([f.text(), csvApi.preview(f)]);
      setCsvText(text);
      const cols = previewRes.data.data?.columns ?? [];
      setAssignments(
        cols.map((c) => ({
          csvName: c.original_name,
          tableCol: autoMatch(c.original_name, columns),
          include: true,
        }))
      );
      setStep("mapping");
    } catch (e: unknown) {
      setError(
        (e as { response?: { data?: { error?: string } } })?.response?.data?.error ??
          "Failed to parse CSV"
      );
    }
  }, [columns]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) processFile(f);
  };

  // ── validate ─────────────────────────────────────────────────────────────

  const runValidation = useCallback(async () => {
    setStep("validating");
    setError(null);
    try {
      const res = await csvApi.validate(csvText, buildMappings());
      setValidation(res.data.data ?? null);
      setStep("validated");
    } catch (e: unknown) {
      setError(
        (e as { response?: { data?: { error?: string } } })?.response?.data?.error ??
          "Validation failed"
      );
      setStep("mapping");
    }
  }, [csvText, buildMappings]);

  useEffect(() => {
    if (validation === null && step === "validated") runValidation();
  }, [validation, step, runValidation]);

  const toggleRow = (row: number) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      next.has(row) ? next.delete(row) : next.add(row);
      return next;
    });
  };

  // ── import ────────────────────────────────────────────────────────────────

  const doImport = async (onError: "stop" | "skip") => {
    setStep("importing");
    setError(null);
    setTaskProgress({ total: 0, processed: 0, inserted: 0, skipped: 0 });
    const colMap: Record<string, string> = {};
    for (const a of assignments.filter((a) => a.include && a.tableCol)) {
      colMap[a.csvName] = a.tableCol;
    }
    try {
      const res = await csvApi.import(csvText, buildMappings(), {
        action: "insert",
        table_name: tableName,
        column_mapping: colMap,
      }, onError);
      const id = res.data.data?.task_id;
      if (!id) throw new Error("No task ID returned");
      setTaskId(id);
    } catch (e: unknown) {
      setError(
        (e as { response?: { data?: { error?: string } } })?.response?.data?.error ??
          "Import failed"
      );
      setStep("validated");
    }
  };

  const reset = () => {
    stopPolling();
    setStep("upload"); setFile(null); setCsvText(""); setAssignments([]);
    setValidation(null); setImportResult(null); setError(null);
    setExpandedRows(new Set()); setNullValues([]); setNullInput("");
    setTaskId(null); setTaskProgress({ total: 0, processed: 0, inserted: 0, skipped: 0 });
  };

  // ── derived ───────────────────────────────────────────────────────────────

  const unmappedIncluded = assignments.filter((a) => a.include && !a.tableCol).length;
  const isReadonly = step === "importing" || step === "done";
  const canValidate = step === "mapping" || (step === "validated" && !validation);
  const usedTableCols = new Set(assignments.filter((a) => a.include && a.tableCol).map((a) => a.tableCol));

  const quickFixes = validation
    ? (() => {
        const map = new Map<string, Set<string>>();
        for (const issue of validation.issues) {
          for (const p of issue.problems) {
            if (!map.has(p.value)) map.set(p.value, new Set());
            map.get(p.value)!.add(p.column);
          }
        }
        return Array.from(map.entries())
          .sort((a, b) => b[1].size - a[1].size)
          .map(([value, cols]) => ({
            value,
            columns: Array.from(cols),
            alreadyAdded: nullValues.includes(value),
          }));
      })()
    : [];

  // ── render ────────────────────────────────────────────────────────────────

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* backdrop */}
      <div className="fixed inset-0 bg-black/40" onClick={step === "importing" ? undefined : onClose} />

      {/* panel */}
      <div className="relative w-full max-w-2xl bg-background border-l shadow-xl flex flex-col h-full">
        {/* header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b flex-shrink-0">
          <div>
            <h2 className="font-semibold text-sm">Import CSV into <span className="font-mono">{tableName}</span></h2>
            <p className="text-xs text-muted-foreground mt-0.5">Map your CSV columns to the table's existing columns</p>
          </div>
          {step !== "upload" && step !== "importing" && (
            <button
              onClick={reset}
              className="ml-auto mr-8 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Start over
            </button>
          )}
          <button
            onClick={step === "importing" ? undefined : onClose}
            disabled={step === "importing"}
            className="ml-auto p-1.5 rounded hover:bg-muted transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* content */}
        <div className="flex-1 overflow-auto p-4 space-y-5">

          {/* drop zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
              dragging ? "border-primary bg-primary/5"
              : step !== "upload" ? "border-border/50 bg-muted/20"
              : "border-border hover:border-primary/50"
            }`}
          >
            {file && !assignments.length ? (
              <div className="flex items-center justify-center gap-2 text-muted-foreground">
                <Loader2 className="w-5 h-5 animate-spin" /> Parsing CSV…
              </div>
            ) : file ? (
              <div className="flex items-center justify-center gap-2 text-sm">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <span className="font-medium">{file.name}</span>
                <span className="text-muted-foreground">({(file.size / 1024).toFixed(1)} KB)</span>
              </div>
            ) : (
              <>
                <Upload className="w-7 h-7 mx-auto mb-3 text-muted-foreground" />
                <p className="text-sm font-medium mb-1">Drop a CSV file here</p>
                <p className="text-xs text-muted-foreground mb-3">or</p>
                <label className="px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg cursor-pointer hover:opacity-90 transition-opacity">
                  Browse
                  <input
                    type="file" accept=".csv,text/csv" className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) processFile(f); }}
                  />
                </label>
              </>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {error}
            </div>
          )}

          {/* column mapping */}
          {assignments.length > 0 && step !== "upload" && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium text-sm">Column Mapping</h3>
                {unmappedIncluded > 0 && (
                  <span className="text-xs text-amber-600 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {unmappedIncluded} column{unmappedIncluded > 1 ? "s" : ""} not mapped
                  </span>
                )}
              </div>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground w-10">Inc.</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground">CSV Column</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground">Table Column</th>
                      <th className="px-3 py-2 text-left font-medium text-muted-foreground">Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignments.map((a, i) => {
                      const colInfo = columns.find((c) => c.column_name === a.tableCol);
                      const csvType = colInfo ? pgTypeToCsvType(colInfo.data_type) : null;
                      const conflict = a.include && a.tableCol &&
                        assignments.some((b, j) => j !== i && b.include && b.tableCol === a.tableCol);
                      return (
                        <tr key={a.csvName} className={`border-t ${!a.include ? "opacity-50" : ""}`}>
                          <td className="px-3 py-2">
                            <input
                              type="checkbox"
                              checked={a.include}
                              disabled={isReadonly}
                              onChange={(e) =>
                                setAssignments((prev) =>
                                  prev.map((x, j) => j === i ? { ...x, include: e.target.checked } : x)
                                )
                              }
                            />
                          </td>
                          <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{a.csvName}</td>
                          <td className="px-3 py-2">
                            <select
                              disabled={isReadonly}
                              className={`px-2 py-1 border rounded text-xs bg-background focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-60 w-full max-w-[200px] ${
                                conflict ? "border-amber-400" : a.include && !a.tableCol ? "border-amber-300" : ""
                              }`}
                              value={a.tableCol}
                              onChange={(e) => {
                                setAssignments((prev) =>
                                  prev.map((x, j) => j === i ? { ...x, tableCol: e.target.value } : x)
                                );
                                setValidation(null);
                              }}
                            >
                              <option value="">-- skip --</option>
                              {columns.map((c) => {
                                const taken = c.column_name !== a.tableCol && usedTableCols.has(c.column_name);
                                return (
                                  <option key={c.column_name} value={c.column_name} disabled={taken}>
                                    {c.column_name}{taken ? " (used)" : ""}
                                    {c.is_primary_key ? " [PK]" : ""}
                                  </option>
                                );
                              })}
                            </select>
                          </td>
                          <td className="px-3 py-2">
                            {csvType ? (
                              <span className="px-2 py-0.5 rounded-full bg-muted text-xs font-mono">{csvType}</span>
                            ) : (
                              <span className="text-xs text-muted-foreground/50">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* null value substitution */}
          {assignments.length > 0 && step !== "upload" && (
            <div className="border rounded-xl p-4 space-y-3 bg-muted/20">
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-sm">Null Value Substitution</h3>
                <span className="text-xs text-muted-foreground">
                  — values treated as <code className="font-mono bg-muted px-1 rounded">NULL</code>
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                {nullValues.length === 0 && (
                  <span className="text-xs text-muted-foreground italic">None configured</span>
                )}
                {nullValues.map((v) => (
                  <NullChip key={v} value={v} onRemove={() => removeNullValue(v)} />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  className="px-2.5 py-1.5 border rounded-lg text-xs font-mono bg-background focus:outline-none focus:ring-2 focus:ring-ring w-32"
                  placeholder='e.g. "N/A"'
                  value={nullInput}
                  onChange={(e) => setNullInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") addNullValue(nullInput); }}
                />
                <button
                  onClick={() => addNullValue(nullInput)}
                  disabled={!nullInput.trim()}
                  className="flex items-center gap-1 px-2.5 py-1.5 border rounded-lg text-xs hover:bg-muted disabled:opacity-40 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Common:</span>
                {COMMON_NULL_VALUES.filter((v) => !nullValues.includes(v)).map((v) => (
                  <button
                    key={v}
                    onClick={() => addNullValue(v)}
                    className="px-2 py-0.5 border rounded-full text-xs font-mono hover:bg-muted transition-colors"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* validate button */}
          {canValidate && (
            <button
              onClick={runValidation}
              disabled={unmappedIncluded === assignments.filter((a) => a.include).length}
              className="flex items-center gap-1.5 px-4 py-2 border rounded-lg text-sm hover:bg-muted transition-colors disabled:opacity-40"
            >
              Validate rows before importing
            </button>
          )}

          {step === "validating" && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" /> Checking all rows…
            </div>
          )}

          {/* validation results */}
          {validation && step !== "importing" && step !== "done" && (
            <div className="space-y-3">
              <h3 className="font-medium text-sm">Validation Results</h3>
              <div className="flex gap-3">
                <ValidationBadge count={validation.total_rows} label="Total rows" color="border-border text-foreground" />
                <ValidationBadge count={validation.valid_count} label="Valid" color="border-green-200 text-green-700 bg-green-50" />
                {validation.invalid_count > 0 && (
                  <ValidationBadge count={validation.invalid_count} label="Invalid" color="border-amber-200 text-amber-700 bg-amber-50" />
                )}
              </div>

              {validation.invalid_count === 0 ? (
                <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 px-3 py-2.5 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> All rows are valid — ready to import.
                </div>
              ) : (
                <>
                  {quickFixes.length > 0 && (
                    <div className="border border-blue-200 bg-blue-50 rounded-xl p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-blue-600" />
                        <h4 className="text-sm font-medium text-blue-900">Quick Fixes</h4>
                      </div>
                      <div className="space-y-2">
                        {quickFixes.map(({ value, columns: cols, alreadyAdded }) => (
                          <div key={value} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white border border-blue-100">
                            <code className="font-mono text-sm font-medium px-2 py-0.5 bg-muted rounded min-w-[40px] text-center">
                              {value === "" ? "(empty)" : value}
                            </code>
                            <span className="text-xs text-muted-foreground flex-1">
                              in{" "}
                              {cols.length <= 3
                                ? cols.map((c) => <strong key={c} className="text-foreground">{c}</strong>)
                                    .reduce<React.ReactNode[]>((acc, el, i) => i === 0 ? [el] : [...acc, ", ", el], [])
                                : <><strong className="text-foreground">{cols.slice(0, 2).join(", ")}</strong> +{cols.length - 2} more</>}
                            </span>
                            {alreadyAdded ? (
                              <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Added
                              </span>
                            ) : (
                              <button
                                onClick={() => addNullValue(value)}
                                className="flex items-center gap-1 px-2.5 py-1 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-700 transition-colors whitespace-nowrap"
                              >
                                <Plus className="w-3 h-3" /> Treat as NULL
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                      {quickFixes.some((f) => !f.alreadyAdded) && (
                        <button
                          onClick={() => quickFixes.filter((f) => !f.alreadyAdded).forEach((f) => addNullValue(f.value))}
                          className="text-xs text-blue-700 font-medium hover:underline"
                        >
                          Add all as null values
                        </button>
                      )}
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2.5 rounded-lg">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                      <span>
                        {validation.invalid_count.toLocaleString()} row{validation.invalid_count !== 1 ? "s have" : " has"} type issues.
                        {validation.truncated && ` Showing first 200.`}
                      </span>
                    </div>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {validation.issues.map((issue) => (
                        <IssueRow
                          key={issue.row}
                          issue={issue}
                          expanded={expandedRows.has(issue.row)}
                          onToggle={() => toggleRow(issue.row)}
                        />
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* import actions */}
          {validation && step !== "importing" && step !== "done" && (
            <div className="flex items-center gap-3">
              {validation.invalid_count === 0 ? (
                <button
                  onClick={() => doImport("stop")}
                  className="px-5 py-2.5 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:opacity-90 transition-opacity"
                >
                  Import {validation.valid_count.toLocaleString()} rows
                </button>
              ) : (
                <>
                  <button
                    onClick={() => doImport("skip")}
                    disabled={validation.valid_count === 0}
                    className="px-5 py-2.5 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
                  >
                    Import {validation.valid_count.toLocaleString()} valid rows
                    <span className="ml-1 opacity-75">(skip {validation.invalid_count.toLocaleString()} invalid)</span>
                  </button>
                  <button
                    onClick={runValidation}
                    className="px-4 py-2.5 border text-sm font-medium rounded-lg hover:bg-muted transition-colors"
                  >
                    Re-validate
                  </button>
                </>
              )}
            </div>
          )}

          {/* import progress */}
          {step === "importing" && (
            <div className="border rounded-xl p-4 bg-muted/10">
              <ProgressBar progress={taskProgress} />
            </div>
          )}

          {/* done */}
          {step === "done" && importResult && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-green-50 border border-green-200 text-green-700 text-sm">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>
                  <strong>{importResult.rows_inserted.toLocaleString()}</strong> rows imported successfully.
                  {importResult.rows_duplicate > 0 && (
                    <span className="text-blue-700 ml-1">
                      <strong>{importResult.rows_duplicate.toLocaleString()}</strong> already existed and were skipped.
                    </span>
                  )}
                  {importResult.rows_skipped > 0 && (
                    <span className="text-amber-700 ml-1">
                      <strong>{importResult.rows_skipped.toLocaleString()}</strong> skipped (errors).
                    </span>
                  )}
                </span>
              </div>
              {importResult.rows_skipped > 0 && (
                <details className="border rounded-lg">
                  <summary className="px-3 py-2 cursor-pointer text-sm text-muted-foreground hover:text-foreground">
                    Skipped rows ({importResult.rows_skipped})
                  </summary>
                  <div className="border-t divide-y max-h-48 overflow-y-auto">
                    {importResult.skipped_details.map((s) => (
                      <div key={s.row} className="px-3 py-2 text-xs">
                        <span className="font-medium text-amber-700">Row {s.row}</span>
                        <span className="text-muted-foreground ml-2 font-mono">{s.error}</span>
                      </div>
                    ))}
                  </div>
                </details>
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => { onSuccess(); onClose(); }}
                  className="px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:opacity-90 transition-opacity"
                >
                  Done — refresh table
                </button>
                <button
                  onClick={reset}
                  className="px-4 py-2 border text-sm rounded-lg hover:bg-muted transition-colors"
                >
                  Import another file
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
