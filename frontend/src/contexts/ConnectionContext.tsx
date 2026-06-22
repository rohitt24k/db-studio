import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import { connectionApi } from "@/api";
import type { ConnectPayload } from "@/api/connection.api";
import { useConnectionStore } from "@/stores/connectionStore";

interface ConnectionState {
  connected: boolean;
  connecting: boolean;
  error: string | null;
}

interface ConnectionContextValue extends ConnectionState {
  connect: (
    payload: ConnectPayload,
    mode?: "string" | "fields",
  ) => Promise<boolean>;
  disconnect: () => Promise<void>;
  setConnected: (v: boolean) => void;
}

const ConnectionContext = createContext<ConnectionContextValue | null>(null);

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ConnectionState>({
    connected: false,
    connecting: false,
    error: null,
  });

  const { saveCredentials, clearCredentials } = useConnectionStore();

  const connect = useCallback(
    async (
      payload: ConnectPayload,
      mode: "string" | "fields" = "string",
    ): Promise<boolean> => {
      setState((s) => ({ ...s, connecting: true, error: null }));
      try {
        const res = await connectionApi.connect(payload);
        const ok = res.data.data?.connected ?? false;
        setState({ connected: ok, connecting: false, error: null });
        if (ok) saveCredentials(payload, mode);
        return ok;
      } catch (err: unknown) {
        const msg =
          (err as { response?: { data?: { error?: string } } })?.response?.data
            ?.error ??
          (err as Error)?.message ??
          "Connection failed";
        setState({ connected: false, connecting: false, error: msg });
        return false;
      }
    },
    [saveCredentials],
  );

  const disconnect = useCallback(async () => {
    await connectionApi.disconnect().catch(() => {});
    clearCredentials();
    setState({ connected: false, connecting: false, error: null });
  }, [clearCredentials]);

  const setConnected = useCallback((v: boolean) => {
    setState((s) => ({ ...s, connected: v }));
  }, []);

  return (
    <ConnectionContext.Provider
      value={{ ...state, connect, disconnect, setConnected }}
    >
      {children}
    </ConnectionContext.Provider>
  );
}

export function useConnection() {
  const ctx = useContext(ConnectionContext);
  if (!ctx)
    throw new Error("useConnection must be used within ConnectionProvider");
  return ctx;
}
