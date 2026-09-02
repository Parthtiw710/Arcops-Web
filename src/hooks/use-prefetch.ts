import { useEffect } from "react";
import { useQueryClient, queryOptions } from "@tanstack/react-query";
import { GATEWAY_URL } from "../config";

const getAuthHeaders = () => {
  const token = localStorage.getItem("arcauth_token") || localStorage.getItem("authx_token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const projectsQueryOptions = queryOptions({
  queryKey: ["projects"],
  queryFn: async () => {
    const res = await fetch(`${GATEWAY_URL}/api/projects`, { headers: getAuthHeaders() });
    if (!res.ok) return [];
    const data = await res.json();
    return data.projects || [];
  },
  staleTime: 60000,
});

export const dbmuxTablesQueryOptions = queryOptions({
  queryKey: ["dbmux-tables"],
  queryFn: async () => {
    const res = await fetch(`${GATEWAY_URL}/rpc/dbmux.v1.DBMuxService/ListTables`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ provider_id: "test-postgres" }),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.tables || [];
  },
  staleTime: 60000,
});

export function usePrefetchConsoleData(enabled: boolean = true) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled) return;

    // Timer 1: 500ms delay after homepage load -> prefetch Frontedge projects via TanStack Query v5 queryOptions
    const projectsTimer = setTimeout(() => {
      queryClient.prefetchQuery(projectsQueryOptions);
    }, 500);

    // Timer 2: 1000ms delay after homepage load -> prefetch DBMux tables via TanStack Query v5 queryOptions
    const dbmuxTimer = setTimeout(() => {
      queryClient.prefetchQuery(dbmuxTablesQueryOptions);
    }, 1000);

    return () => {
      clearTimeout(projectsTimer);
      clearTimeout(dbmuxTimer);
    };
  }, [queryClient, enabled]);
}
