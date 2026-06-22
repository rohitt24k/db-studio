import { useEffect, useState } from "react";
import { schemaApi } from "@/api";
import type { TableInfo } from "@/types";
import { Database, Table2, Upload, Terminal, RefreshCw, Loader2, LogOut, ChevronRight } from "lucide-react";

export type ActiveView = { kind: "table"; name: string } | { kind: "query" } | { kind: "csv" };

interface SidebarProps {
  activeView: ActiveView | null;
  onSelect: (view: ActiveView) => void;
  onDisconnect: () => void;
}

export default function Sidebar({ activeView, onSelect, onDisconnect }: SidebarProps) {
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTables = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await schemaApi.listTables();
      setTables(res.data.data ?? []);
    } catch {
      setError("Failed to load tables");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadTables(); }, []);

  const isActive = (view: ActiveView) => {
    if (view.kind !== activeView?.kind) return false;
    if (view.kind === "table" && activeView?.kind === "table") return view.name === activeView.name;
    return true;
  };

  return (
    <aside className="w-64 flex-shrink-0 h-full flex flex-col border-r bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-2 px-4 py-3 border-b">
        <Database className="w-5 h-5 text-sidebar-primary" />
        <span className="font-semibold text-sm">DB Studio</span>
        <span className="ml-auto flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-green-500" title="Connected" />
        </span>
      </div>

      <nav className="p-2 border-b space-y-0.5">
        <button
          onClick={() => onSelect({ kind: "query" })}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${isActive({ kind: "query" }) ? "bg-sidebar-accent text-sidebar-accent-foreground" : "hover:bg-sidebar-accent/50"}`}
        >
          <Terminal className="w-4 h-4" />
          Query Editor
        </button>
        <button
          onClick={() => onSelect({ kind: "csv" })}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${isActive({ kind: "csv" }) ? "bg-sidebar-accent text-sidebar-accent-foreground" : "hover:bg-sidebar-accent/50"}`}
        >
          <Upload className="w-4 h-4" />
          Import CSV
        </button>
      </nav>

      <div className="flex items-center gap-1 px-3 py-2 border-b">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex-1">Tables</span>
        <button onClick={loadTables} disabled={loading} className="p-1 rounded hover:bg-sidebar-accent/50 text-muted-foreground transition-colors">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {error && <p className="px-3 py-2 text-xs text-destructive">{error}</p>}
        {tables.map((t) => (
          <button
            key={t.table_name}
            onClick={() => onSelect({ kind: "table", name: t.table_name })}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors group ${isActive({ kind: "table", name: t.table_name }) ? "bg-sidebar-accent text-sidebar-accent-foreground" : "hover:bg-sidebar-accent/50"}`}
          >
            <Table2 className="w-4 h-4 flex-shrink-0 text-muted-foreground" />
            <span className="flex-1 text-left truncate">{t.table_name}</span>
            <span className="text-xs text-muted-foreground">{t.row_count.toLocaleString()}</span>
            <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-50 flex-shrink-0" />
          </button>
        ))}
        {!loading && tables.length === 0 && !error && (
          <p className="px-3 py-4 text-xs text-muted-foreground text-center">No tables found</p>
        )}
      </div>

      <div className="p-2 border-t">
        <button
          onClick={onDisconnect}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Disconnect
        </button>
      </div>
    </aside>
  );
}
