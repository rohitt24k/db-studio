import { QueryClient } from "@tanstack/react-query";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
      gcTime: 1000 * 60 * 60 * 24, // 24h — required for persister to keep cache
    },
  },
});

export const localStoragePersister = createAsyncStoragePersister({
  storage: window.localStorage,
  key: "db-studio-cache",
});
