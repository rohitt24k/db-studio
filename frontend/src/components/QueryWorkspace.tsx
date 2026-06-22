import { useState } from "react";
import { queryApi } from "@/api";
import type { QueryResult } from "@/types";
import { Play, Loader2, AlertCircle, Clock } from "lucide-react";

export default function QueryWorkspace() {
  const [sql, setSql] = useState("SELECT version();");
  const [result, setResult] = useState<QueryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    if (!sql.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await queryApi.execute(sql);
      if (res.data.success && res.data.data) {
        setResult(res.data.data);
      } else {
        setError(res.data.error ?? "Query failed");
      }
    } catch (e: unknown) {
      setError((e as { response?: { data?: { error?: string } } })?.response?.data?.error ?? (e as Error)?.message ?? "Query failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3 border-b flex-shrink-0">
        <h2 className="font-semibold text-sm">Query Editor</h2>
        <div className="ml-auto">
          <button
            onClick={run}
            disabled={loading}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            Run
          </button>
        </div>
      </div>

      <div className="p-4 border-b flex-shrink-0">
        <textarea
          className="w-full h-40 px-3 py-2 border rounded-lg bg-background font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
              e.preventDefault();
              run();
            }
          }}
          placeholder="SELECT * FROM your_table LIMIT 10;"
          spellCheck={false}
        />
        <p className="mt-1 text-xs text-muted-foreground">Ctrl+Enter to run</p>
      </div>

      <div className="flex-1 overflow-auto p-4">
        {error && (
          <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <pre className="font-mono text-xs whitespace-pre-wrap">{error}</pre>
          </div>
        )}

        {result && (
          <div>
            <div className="flex items-center gap-3 mb-3">
              <span className="text-sm font-medium">{result.row_count.toLocaleString()} rows</span>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="w-3.5 h-3.5" />
                {result.execution_time_ms}ms
              </span>
              {result.truncated && (
                <span className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  <AlertCircle className="w-3 h-3" />
                  Results capped at 1000 rows
                </span>
              )}
            </div>

            {result.columns.length > 0 && (
              <div className="overflow-auto border rounded-lg">
                <table className="w-full text-sm border-collapse">
                  <thead className="bg-muted/80 sticky top-0">
                    <tr>
                      {result.columns.map((col) => (
                        <th key={col} className="px-3 py-2 text-left font-medium text-muted-foreground border-b whitespace-nowrap">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((row, i) => (
                      <tr key={i} className="hover:bg-muted/30">
                        {result.columns.map((col) => {
                          const v = row[col];
                          return (
                            <td key={col} className="px-3 py-1.5 border-b max-w-[300px] truncate">
                              <span className={v == null ? "text-muted-foreground italic" : ""}>
                                {v == null ? "null" : typeof v === "object" ? JSON.stringify(v) : String(v)}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {result.row_count === 0 && result.columns.length === 0 && (
              <p className="text-sm text-muted-foreground">Query executed successfully.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
