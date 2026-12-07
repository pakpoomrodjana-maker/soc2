"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type Health = {
  status: string;
  service: string;
  timestamp: string;
};

type State =
  | { kind: "loading" }
  | { kind: "ok"; data: Health }
  | { kind: "error"; message: string };

export function BackendStatus() {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch(`${API_URL}/api/health`, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as Health;
        if (!cancelled) setState({ kind: "ok", data });
      } catch (error) {
        if (!cancelled) {
          setState({
            kind: "error",
            message: error instanceof Error ? error.message : "Unknown error",
          });
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  function checkAgain() {
    setState({ kind: "loading" });
    setAttempt((value) => value + 1);
  }

  return (
    <div className="w-full max-w-xl rounded-xl border border-black/10 bg-white p-6 text-left dark:border-white/15 dark:bg-zinc-900">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-semibold text-black dark:text-zinc-50">
          Backend connection
        </h2>
        <button
          onClick={checkAgain}
          className="rounded-full border border-black/10 px-3 py-1.5 text-sm font-medium transition-colors hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
        >
          Check again
        </button>
      </div>

      <p className="mt-2 font-mono text-xs text-zinc-500 dark:text-zinc-400">
        {API_URL}/api/health
      </p>

      <div className="mt-4 text-sm">
        {state.kind === "loading" && (
          <span className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-amber-500" />
            Connecting…
          </span>
        )}

        {state.kind === "ok" && (
          <div className="space-y-1">
            <span className="flex items-center gap-2 font-medium text-emerald-600 dark:text-emerald-400">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Connected
            </span>
            <pre className="overflow-x-auto rounded-lg bg-zinc-100 p-3 font-mono text-xs text-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
              {JSON.stringify(state.data, null, 2)}
            </pre>
          </div>
        )}

        {state.kind === "error" && (
          <div className="space-y-1">
            <span className="flex items-center gap-2 font-medium text-red-600 dark:text-red-400">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              Not reachable
            </span>
            <p className="text-zinc-600 dark:text-zinc-400">
              {state.message}. Is the backend running on port 3001?
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
