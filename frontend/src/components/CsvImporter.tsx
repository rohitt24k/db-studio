import { useState, useCallback, useEffect, useRef } from "react";
import { csvApi, schemaApi } from "@/api";
import type {
  CsvColumnMapping,
  CsvColumnPreview,
  CsvImportResult,
  CsvInferredType,
  CsvRowIssue,
  CsvValidationResult,
  ImportTask,
  TableInfo,
  TaskProgress,
} from "@/types";
import {
  Upload, Loader2, CheckCircle2, AlertCircle, AlertTriangle,
  ChevronDown, ChevronRight, X, Info, Zap, Plus,
} from "lucide-react";

const TYPE_OPTIONS: CsvInferredType[] = ["text", "integer", "bigint", "float", "boolean", "date", "timestamp"];

const COMMON_NULL_VALUES = ["-", "N/A", "n/a", "NA", "NULL", "null", "#N/A", "none", "None", "?"];

const POLL_INTERVAL_MS = 1500;

// ─── helpers ──────────────────────────────────────────────────────────────────

function computeQuickFixes(
  issues: CsvRowIssue[],
  currentNullValues: string[]
): Array<{ value: string; columns: string[]; alreadyAdded: boolean }> {
  const map = new Map<string, Set<string>>();
  for (const issue of issues) {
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
      alreadyAdded: currentNullValues.includes(value),
    }));
}

// ─── sub-components ────────────────────────────────────────────────────────────

function NullValueChip({ value, onRemove }: { value: string; onRemove: () => void }) {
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
      <button onClick={onToggle}
        className="w-full flex items-center gap-2 px-3 py-2 bg-amber-50 hover:bg-amber-100 transition-colors text-left"
      >
        {expanded
          ? <ChevronDown className="w-4 h-4 flex-shrink-0 text-amber-600" />
          : <ChevronRight className="w-4 h-4 flex-shrink-0 text-amber-600" />}
        <span className="text-sm font-medium text-amber-800">Row {issue.row}</span>
        <span className="text-xs text-amber-600 ml-1">
          {issue.problems.length} {issue.problems.length === 1 ? "problem" : "problems"}
        </span>
        <span className="ml-auto text-xs text-amber-500 font-mono truncate max-w-[300px]">
          {Object.values(issue.values).slice(0, 3).join(", ")}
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

function ImportProgressBar({ progress }: { progress: TaskProgress }) {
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
        <div
          className="h-full bg-primary rounded-full transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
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

type Step = "upload" | "mapping" | "validating" | "validated" | "importing" | "done";

export default function CsvImporter() {
  // file state
  const [step, setStep] = useState<Step>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [csvText, setCsvText] = useState("");
  const [preview, setPreview] = useState<CsvColumnPreview[] | null>(null);
  const [mappings, setMappings] = useState<CsvColumnMapping[]>([]);
  const [tables, setTables] = useState<TableInfo[]>([]);

  // null value substitution
  const [nullValues, setNullValues] = useState<string[]>([]);
  const [nullInput, setNullInput] = useState("");

  // validation state
  const [validation, setValidation] = useState<CsvValidationResult | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  // import target
  const [action, setAction] = useState<"create" | "insert">("create");
  const [newTableName, setNewTableName] = useState("");
  const [existingTable, setExistingTable] = useState("");
  const [colMap, setColMap] = useState<Record<string, string>>({});

  // background task / polling
  const [taskId, setTaskId] = useState<string | null>(null);
  const [taskProgress, setTaskProgress] = useState<TaskProgress>({ total: 0, processed: 0, inserted: 0, skipped: 0 });
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // result / errors
  const [importResult, setImportResult] = useState<CsvImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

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
        // transient network error — keep polling
      }
    }, POLL_INTERVAL_MS);

    return stopPolling;
  }, [step, taskId, stopPolling]);

  // ── null value helpers ───────────────────────────────────────────────────

  const addNullValue = useCallback((val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    setNullValues((prev) => prev.includes(trimmed) ? prev : [...prev, trimmed]);
    setNullInput("");
    setValidation(null);
  }, []);

  const removeNullValue = useCallback((val: string) => {
    setNullValues((prev) => prev.filter((v) => v !== val));
    setValidation(null);
  }, []);

  const buildMappingsWithNulls = useCallback((): CsvColumnMapping[] =>
    mappings.map((m) => ({ ...m, null_values: nullValues })),
    [mappings, nullValues]
  );

  // ── upload & parse ──────────────────────────────────────────────────────

  const processFile = useCallback(async (f: File) => {
    setFile(f);
    setError(null);
    setValidation(null);
    setImportResult(null);
    setStep("upload");
    try {
      const [text, previewRes, tablesRes] = await Promise.all([
        f.text(),
        csvApi.preview(f),
        schemaApi.listTables(),
      ]);
      setCsvText(text);
      const cols = previewRes.data.data?.columns ?? [];
      setPreview(cols);
      setMappings(cols.map((c) => ({
        original_name: c.original_name,
        target_name: c.original_name,
        type: c.inferred_type,
        include: true,
        is_primary_key: false,
      })));
      setTables(tablesRes.data.data ?? []);
      setStep("mapping");
    } catch (e: unknown) {
      setError(
        (e as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        "Failed to parse CSV"
      );
    }
  }, []);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) processFile(f);
  };

  // ── validation ──────────────────────────────────────────────────────────

  const runValidation = useCallback(async () => {
    setStep("validating");
    setError(null);
    try {
      const res = await csvApi.validate(csvText, buildMappingsWithNulls());
      setValidation(res.data.data ?? null);
      setStep("validated");
    } catch (e: unknown) {
      setError(
        (e as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        "Validation failed"
      );
      setStep("mapping");
    }
  }, [csvText, buildMappingsWithNulls]);

  // Auto re-validate when null values change and we already have a result
  useEffect(() => {
    if (validation === null && step === "validated") {
      runValidation();
    }
  }, [validation, step, runValidation]);

  const toggleRow = (row: number) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      next.has(row) ? next.delete(row) : next.add(row);
      return next;
    });
  };

  // ── import ──────────────────────────────────────────────────────────────

  const doImport = async (onError: "stop" | "skip") => {
    setStep("importing");
    setError(null);
    setTaskProgress({ total: 0, processed: 0, inserted: 0, skipped: 0 });
    try {
      const target =
        action === "create"
          ? { action: "create" as const, table_name: newTableName }
          : { action: "insert" as const, table_name: existingTable, column_mapping: colMap };
      const res = await csvApi.import(csvText, buildMappingsWithNulls(), target, onError);
      const id = res.data.data?.task_id;
      if (!id) throw new Error("No task ID returned");
      setTaskId(id);
      // polling starts via the useEffect above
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
    setStep("upload"); setFile(null); setCsvText(""); setPreview(null);
    setMappings([]); setValidation(null); setImportResult(null);
    setError(null); setExpandedRows(new Set()); setNullValues([]); setNullInput("");
    setTaskId(null); setTaskProgress({ total: 0, processed: 0, inserted: 0, skipped: 0 });
  };

  // ── derived state ───────────────────────────────────────────────────────

  const isFileLoading = file !== null && !preview && step === "upload";
  const targetOk =
    (action === "create" && newTableName.trim() !== "") ||
    (action === "insert" && existingTable !== "");
  const isReadonly = step === "importing" || step === "done";
  const quickFixes = validation ? computeQuickFixes(validation.issues, nullValues) : [];

  // ── render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* header */}
      <div className="px-4 py-3 border-b flex-shrink-0 flex items-center gap-3">
        <h2 className="font-semibold text-sm">Import CSV</h2>
        {step !== "upload" && (
          <button onClick={reset}
            className="ml-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-3.5 h-3.5" /> Start over
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-5">

        {/* ── drop zone ── */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
            dragging ? "border-primary bg-primary/5"
            : step !== "upload" ? "border-border/50 bg-muted/20"
            : "border-border hover:border-primary/50"
          }`}
        >
          {isFileLoading ? (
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
              <Upload className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
              <p className="text-sm font-medium mb-1">Drop a CSV file here</p>
              <p className="text-xs text-muted-foreground mb-3">or</p>
              <label className="px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg cursor-pointer hover:opacity-90 transition-opacity">
                Browse
                <input type="file" accept=".csv,text/csv" className="hidden"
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

        {/* ── column mapping ── */}
        {preview && step !== "upload" && (
          <div>
            <h3 className="font-medium text-sm mb-2">Column Mapping</h3>
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">Include</th>
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">CSV Column</th>
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">Target Name</th>
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">Type</th>
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">PK</th>
                    <th className="px-3 py-2 text-left font-medium text-muted-foreground">Sample Values</th>
                  </tr>
                </thead>
                <tbody>
                  {mappings.map((m, i) => {
                    const targetBytes = new TextEncoder().encode(m.target_name).length;
                    const tooLong = targetBytes > 63;
                    return (
                      <tr key={m.original_name} className={`border-t ${!m.include ? "opacity-50" : ""}`}>
                        <td className="px-3 py-2">
                          <input type="checkbox" checked={m.include} disabled={isReadonly}
                            onChange={(e) => setMappings((ms) => ms.map((x, j) => j === i ? { ...x, include: e.target.checked } : x))}
                          />
                        </td>
                        <td className="px-3 py-2 text-muted-foreground font-mono text-xs max-w-[160px] truncate" title={m.original_name}>
                          {m.original_name}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex flex-col gap-0.5">
                            <input
                              disabled={isReadonly}
                              className={`px-2 py-1 border rounded text-xs bg-background focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-60 w-full min-w-[140px] ${tooLong ? "border-amber-400 focus:ring-amber-400" : ""}`}
                              value={m.target_name}
                              onChange={(e) => setMappings((ms) => ms.map((x, j) => j === i ? { ...x, target_name: e.target.value } : x))}
                            />
                            {tooLong && (
                              <span className="text-[10px] text-amber-600 leading-tight">
                                {targetBytes}b — PostgreSQL trims to 63
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          <select disabled={isReadonly}
                            className="px-2 py-1 border rounded text-xs bg-background focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-60"
                            value={m.type}
                            onChange={(e) => {
                              setMappings((ms) => ms.map((x, j) => j === i ? { ...x, type: e.target.value as CsvInferredType } : x));
                              setValidation(null);
                            }}
                          >
                            {TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                          </select>
                        </td>
                        <td className="px-3 py-2">
                          <input type="checkbox" checked={!!m.is_primary_key} disabled={isReadonly}
                            onChange={(e) => setMappings((ms) => ms.map((x, j) => j === i ? { ...x, is_primary_key: e.target.checked } : x))}
                          />
                        </td>
                        <td className="px-3 py-2 text-xs text-muted-foreground font-mono truncate max-w-[160px]">
                          {preview[i]?.sample_values.slice(0, 2).filter(Boolean).join(", ")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── null value substitution ── */}
        {preview && step !== "upload" && (
          <div className="border rounded-xl p-4 space-y-3 bg-muted/20">
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-sm">Null Value Substitution</h3>
              <span className="text-xs text-muted-foreground">
                — values below are treated as <code className="font-mono bg-muted px-1 rounded">NULL</code> in every column
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 min-h-[28px]">
              {nullValues.length === 0 && (
                <span className="text-xs text-muted-foreground italic">No null substitutions configured</span>
              )}
              {nullValues.map((v) => (
                <NullValueChip key={v} value={v} onRemove={() => removeNullValue(v)} />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                className="px-2.5 py-1.5 border rounded-lg text-xs font-mono bg-background focus:outline-none focus:ring-2 focus:ring-ring w-36"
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

        {/* ── validate button ── */}
        {(step === "mapping" || (step === "validated" && !validation)) && (
          <button onClick={runValidation}
            className="flex items-center gap-1.5 px-4 py-2 border rounded-lg text-sm hover:bg-muted transition-colors"
          >
            Validate rows before importing
          </button>
        )}

        {step === "validating" && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" /> Checking all rows…
          </div>
        )}

        {/* ── validation results ── */}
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
                {/* ── quick fixes ── */}
                {quickFixes.length > 0 && (
                  <div className="border border-blue-200 bg-blue-50 rounded-xl p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-blue-600" />
                      <h4 className="text-sm font-medium text-blue-900">Quick Fixes</h4>
                      <span className="text-xs text-blue-600">
                        Add problematic values as null substitutions to fix entire columns at once
                      </span>
                    </div>

                    <div className="space-y-2">
                      {quickFixes.map(({ value, columns, alreadyAdded }) => (
                        <div key={value}
                          className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white border border-blue-100"
                        >
                          <code className="font-mono text-sm font-medium px-2 py-0.5 bg-muted rounded min-w-[40px] text-center">
                            {value === "" ? "(empty)" : value}
                          </code>
                          <span className="text-xs text-muted-foreground flex-1">
                            causes failures in{" "}
                            {columns.length <= 3
                              ? columns.map((c) => <strong key={c} className="text-foreground">{c}</strong>)
                                  .reduce<React.ReactNode[]>((acc, el, i) => i === 0 ? [el] : [...acc, ", ", el], [])
                              : <><strong className="text-foreground">{columns.slice(0, 2).join(", ")}</strong> and {columns.length - 2} more columns</>
                            }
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

                {/* ── row-level issues ── */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2.5 rounded-lg">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>
                      {validation.invalid_count.toLocaleString()} row{validation.invalid_count !== 1 ? "s have" : " has"} type issues.
                      {validation.truncated && ` Showing details for the first 200.`}
                      {" "}You can import only the {validation.valid_count.toLocaleString()} valid rows, or use the quick fixes above.
                    </span>
                  </div>

                  <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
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

        {/* ── import target ── */}
        {validation && step !== "importing" && step !== "done" && (
          <div className="space-y-3">
            <h3 className="font-medium text-sm">Import Target</h3>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="radio" name="action" value="create" checked={action === "create"} onChange={() => setAction("create")} />
                Create new table
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="radio" name="action" value="insert" checked={action === "insert"} onChange={() => setAction("insert")} />
                Insert into existing table
              </label>
            </div>

            {action === "create" && (
              <input
                className="px-3 py-2 border rounded-lg bg-background text-sm font-mono focus:outline-none focus:ring-2 focus:ring-ring w-64"
                value={newTableName}
                onChange={(e) => setNewTableName(e.target.value)}
                placeholder="new_table_name"
              />
            )}

            {action === "insert" && (
              <div className="space-y-2">
                <select
                  className="px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring w-64"
                  value={existingTable}
                  onChange={(e) => setExistingTable(e.target.value)}
                >
                  <option value="">Select table…</option>
                  {tables.map((t) => <option key={t.table_name} value={t.table_name}>{t.table_name}</option>)}
                </select>
                {existingTable && (
                  <div className="space-y-1.5">
                    <p className="text-xs text-muted-foreground">Map CSV columns → table columns:</p>
                    {mappings.filter((m) => m.include).map((m) => (
                      <div key={m.original_name} className="flex items-center gap-2 text-sm">
                        <span className="font-mono text-xs w-36 text-muted-foreground truncate">{m.original_name}</span>
                        <span className="text-muted-foreground">→</span>
                        <input
                          className="px-2 py-1 border rounded text-xs bg-background focus:outline-none focus:ring-1 focus:ring-ring w-36"
                          value={colMap[m.original_name] ?? m.target_name}
                          onChange={(e) => setColMap((c) => ({ ...c, [m.original_name]: e.target.value }))}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-3 pt-1">
              {validation.invalid_count === 0 ? (
                <button
                  onClick={() => doImport("stop")}
                  disabled={!targetOk}
                  className="px-5 py-2.5 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  Import {validation.valid_count.toLocaleString()} rows
                </button>
              ) : (
                <>
                  <button
                    onClick={() => doImport("skip")}
                    disabled={!targetOk || validation.valid_count === 0}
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
          </div>
        )}

        {/* ── import progress ── */}
        {step === "importing" && (
          <div className="border rounded-xl p-4 bg-muted/10">
            <ImportProgressBar progress={taskProgress} />
          </div>
        )}

        {/* ── import result ── */}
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
                    <strong>{importResult.rows_skipped.toLocaleString()}</strong> rows skipped (errors).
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

            <button onClick={reset}
              className="px-4 py-2 border text-sm rounded-lg hover:bg-muted transition-colors"
            >
              Import another file
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
