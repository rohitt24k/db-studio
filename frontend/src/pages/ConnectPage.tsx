import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useConnection } from "@/contexts/ConnectionContext";
import { useConnectionStore } from "@/stores/connectionStore";
import { Database, Loader2 } from "lucide-react";

type Mode = "string" | "fields";

export default function ConnectPage() {
  const { connect, connecting, error } = useConnection();
  const navigate = useNavigate();
  const { lastPayload, lastMode } = useConnectionStore();

  const [mode, setMode] = useState<Mode>(lastMode);
  const [connString, setConnString] = useState(lastPayload?.connectionString ?? "");
  const [fields, setFields] = useState({
    host: lastPayload?.host ?? "localhost",
    port: lastPayload?.port ?? "5432",
    database: lastPayload?.database ?? "",
    user: lastPayload?.user ?? "",
    password: lastPayload?.password ?? "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = mode === "string" ? { connectionString: connString } : { ...fields };
    const ok = await connect(payload, mode);
    if (ok) navigate("/workspace");
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 bg-primary rounded-lg">
            <Database className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">DB Studio</h1>
            <p className="text-muted-foreground text-sm">PostgreSQL management UI</p>
          </div>
        </div>

        <div className="border rounded-xl p-6 bg-card shadow-sm">
          <div className="flex gap-1 mb-6 p-1 bg-muted rounded-lg">
            <button
              type="button"
              onClick={() => setMode("string")}
              className={`flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-colors ${mode === "string" ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              Connection String
            </button>
            <button
              type="button"
              onClick={() => setMode("fields")}
              className={`flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-colors ${mode === "fields" ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              Individual Fields
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "string" ? (
              <div>
                <label className="block text-sm font-medium mb-1.5">Connection String</label>
                <input
                  className="w-full px-3 py-2 border rounded-lg bg-background text-sm font-mono focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="postgresql://user:password@localhost:5432/dbname"
                  value={connString}
                  onChange={(e) => setConnString(e.target.value)}
                  required
                />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Host</label>
                    <input className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" value={fields.host} onChange={(e) => setFields((f) => ({ ...f, host: e.target.value }))} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Port</label>
                    <input className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" value={fields.port} onChange={(e) => setFields((f) => ({ ...f, port: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Database</label>
                  <input className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" value={fields.database} onChange={(e) => setFields((f) => ({ ...f, database: e.target.value }))} required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1.5">User</label>
                    <input className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" value={fields.user} onChange={(e) => setFields((f) => ({ ...f, user: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5">Password</label>
                    <input type="password" className="w-full px-3 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" value={fields.password} onChange={(e) => setFields((f) => ({ ...f, password: e.target.value }))} />
                  </div>
                </div>
              </>
            )}

            {error && (
              <div className="px-3 py-2 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={connecting}
              className="w-full py-2.5 px-4 bg-primary text-primary-foreground rounded-lg text-sm font-medium flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {connecting && <Loader2 className="w-4 h-4 animate-spin" />}
              {connecting ? "Connecting…" : "Connect"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
