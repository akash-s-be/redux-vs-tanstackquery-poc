'use client';

import { useEffect, useState } from 'react';
import UserTable from '@/components/UserTable';
import { PaginatedUsersResponse } from '@/lib/types';
import { trackedFetch } from '@/lib/telemetry';
import { AlertTriangle, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';

export default function NaiveUseEffectBaselinePage() {
  const [page, setPage] = useState(1);
  const [role, setRole] = useState('All');
  const [useAbortFix, setUseAbortFix] = useState(false);
  const [data, setData] = useState<PaginatedUsersResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requestCounter, setRequestCounter] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let ignore = false;

    async function load() {
      setIsLoading(true);
      setError(null);
      setRequestCounter((c) => c + 1);

      try {
        const res = await trackedFetch(
          `/api/users/paginated?page=${page}&limit=6&role=${encodeURIComponent(role)}&delay=700`,
          useAbortFix ? { signal: controller.signal } : undefined,
          'Raw useEffect',
          `page=${page}, role=${role}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as PaginatedUsersResponse;
        if (!ignore) {
          setData(json);
          setIsLoading(false);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!ignore) {
          setError((err as Error).message);
          setIsLoading(false);
        }
      }
    }

    load();
    return () => {
      ignore = true;
      if (useAbortFix) controller.abort();
    };
  }, [page, role, useAbortFix]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/60 dark:bg-amber-950/20 p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-6 h-6" />
            <h1 className="text-2xl font-bold">Naive useEffect + fetch Baseline</h1>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-mono bg-amber-200/70 dark:bg-amber-900 text-amber-900 dark:text-amber-100">
            Total manual requests fired: {requestCounter}
          </span>
        </div>
        <p className="text-sm text-slate-700 dark:text-slate-300">
          Compare this manual baseline against <strong>RTK Query</strong> and <strong>TanStack Query</strong>: clicking back to Page 1 still triggers a brand-new loading spinner and network fetch because there is <strong>zero cache, zero background SWR, zero deduplication, and manual AbortController boilerplate</strong>.
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={useAbortFix}
              onChange={(e) => setUseAbortFix(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Enable manual AbortController cleanup</span>
          </label>

          <div className="flex items-center gap-2">
            <label htmlFor="naive-role" className="text-sm font-medium">
              Role:
            </label>
            <select
              id="naive-role"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              <option value="All">All</option>
              <option value="Admin">Admin</option>
              <option value="Editor">Editor</option>
              <option value="Viewer">Viewer</option>
              <option value="User">User</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-200 text-sm">
          {error}
        </div>
      )}

      <UserTable users={data?.data} isLoading={isLoading} caption="Naive useEffect paginated directory" />

      <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <span className="text-sm text-slate-600 dark:text-slate-400 flex items-center gap-2">
          Page {page} of {data?.totalPages ?? '?'}
          {isLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-500" />}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
          <button
            type="button"
            disabled={!data?.nextId}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium disabled:opacity-40"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
