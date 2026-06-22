import { useEffect, useRef, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";
import {
  ConnectionProvider,
  useConnection,
} from "@/contexts/ConnectionContext";
import { useConnectionStore } from "@/stores/connectionStore";
import ConnectPage from "@/pages/ConnectPage";
import WorkspacePage from "@/pages/WorkspacePage";
import { Database, Loader2 } from "lucide-react";

function AutoConnect({ onReady }: { onReady: () => void }) {
  const { connect } = useConnection();
  const navigate = useNavigate();
  const { lastPayload, lastMode } = useConnectionStore();
  const attempted = useRef(false);

  useEffect(() => {
    if (attempted.current) return;
    attempted.current = true;

    if (!lastPayload) {
      onReady();
      return;
    }

    connect(lastPayload, lastMode).then((ok) => {
      if (ok) navigate("/workspace", { replace: true });
      onReady();
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}

function AppRoutes() {
  const { lastPayload } = useConnectionStore();
  const [ready, setReady] = useState(!lastPayload); // skip gate if nothing to reconnect

  if (!ready) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <div className="p-3 bg-primary/10 rounded-xl">
          <Database className="w-7 h-7 text-primary" />
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          Reconnecting…
        </div>
        <AutoConnect onReady={() => setReady(true)} />
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<ConnectPage />} />
      <Route path="/workspace" element={<WorkspacePage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ConnectionProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ConnectionProvider>
  );
}
