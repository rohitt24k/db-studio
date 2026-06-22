import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useConnection } from "@/contexts/ConnectionContext";
import Sidebar, { type ActiveView } from "@/components/Sidebar";
import TableView from "@/components/TableView";
import QueryWorkspace from "@/components/QueryWorkspace";
import CsvImporter from "@/components/CsvImporter";
import McpInfoPanel from "@/components/McpInfoPanel";
import { Info } from "lucide-react";

export default function WorkspacePage() {
  const { connected, disconnect } = useConnection();
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState<ActiveView | null>({ kind: "query" });
  const [showMcpInfo, setShowMcpInfo] = useState(false);

  useEffect(() => {
    if (!connected) navigate("/", { replace: true });
  }, [connected, navigate]);

  const handleDisconnect = async () => {
    await disconnect();
    navigate("/", { replace: true });
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <header className="flex items-center px-4 py-2 border-b bg-card flex-shrink-0">
        <span className="font-semibold text-sm mr-auto">DB Studio</span>
        <button
          onClick={() => setShowMcpInfo((v) => !v)}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-colors ${showMcpInfo ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"}`}
        >
          <Info className="w-3.5 h-3.5" />
          MCP
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <Sidebar activeView={activeView} onSelect={setActiveView} onDisconnect={handleDisconnect} />

        <main className="flex-1 overflow-hidden flex flex-col">
          {showMcpInfo && (
            <div className="border-b flex-shrink-0">
              <McpInfoPanel onClose={() => setShowMcpInfo(false)} />
            </div>
          )}

          <div className="flex-1 overflow-hidden">
            {activeView?.kind === "table" && <TableView tableName={activeView.name} key={activeView.name} />}
            {activeView?.kind === "query" && <QueryWorkspace />}
            {activeView?.kind === "csv" && <CsvImporter />}
            {!activeView && (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                Select a table or tool from the sidebar
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
