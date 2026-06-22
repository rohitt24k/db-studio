import { useEffect, useState } from "react";
import { mcpApi } from "@/api";
import type { McpInfo } from "@/types";
import { X, Copy, Check, Loader2 } from "lucide-react";

export default function McpInfoPanel({ onClose }: { onClose: () => void }) {
  const [info, setInfo] = useState<McpInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    mcpApi.getInfo().then((res) => setInfo(res.data.data ?? null)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="bg-card px-4 py-3">
      <div className="flex items-center gap-2 mb-3">
        <h3 className="font-semibold text-sm">MCP Server Info</h3>
        <button onClick={onClose} className="ml-auto p-1 hover:bg-muted rounded text-muted-foreground">
          <X className="w-4 h-4" />
        </button>
      </div>

      {loading && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="w-3.5 h-3.5 animate-spin" />Loading…</div>}

      {info && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${info.db_connected ? "bg-green-500" : "bg-red-400"}`} />
            <span className="text-xs text-muted-foreground">{info.db_connected ? "DB connected" : "DB not connected"}</span>
          </div>

          <div>
            <p className="text-xs font-medium mb-1.5">Endpoint</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 px-3 py-1.5 bg-muted rounded-lg text-xs font-mono">{info.endpoint}</code>
              <button
                onClick={() => copy(info.endpoint)}
                className="p-1.5 hover:bg-muted rounded-lg text-muted-foreground transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Transport: {info.transport} &bull; Method: {info.method}</p>
          </div>

          <div>
            <p className="text-xs font-medium mb-1.5">Available Tools</p>
            <div className="flex flex-wrap gap-1.5">
              {info.tools.map((t) => (
                <span key={t} className="px-2 py-0.5 bg-muted rounded text-xs font-mono">{t}</span>
              ))}
            </div>
          </div>

          <div className="px-3 py-2 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground">{info.usage}</p>
          </div>
        </div>
      )}
    </div>
  );
}
