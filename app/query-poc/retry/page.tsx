'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { trackedFetch } from '@/lib/telemetry';
import { ArrowLeft, AlertTriangle, CheckCircle2, Play, RotateCcw } from 'lucide-react';

export default function RetryPage() {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<'fail-twice' | 'always-fail'>('fail-twice');
  const [exponential, setExponential] = useState(true);
  const [runId, setRunId] = useState('initial');

  const { data, error, isError, isFetching, failureCount } = useQuery({
    queryKey: ['flaky', runId, mode],
    queryFn: async ({ signal }) => {
      const res = await trackedFetch(
        `/api/flaky?key=${encodeURIComponent(runId)}&mode=${mode}`,
        { signal },
        'TanStack Query',
        `retry (${mode})`
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'API failed with 500');
      }
      return res.json() as Promise<{ message: string; attemptsRequired: number; currentAttempt: number }>;
    },
    retry: 2, // 1 initial + 2 retries = 3 total attempts
    retryDelay: (attemptIndex) =>
      exponential ? Math.min(1000 * 2 ** attemptIndex, 8000) : 900,
  });

  const restartTest = async () => {
    const nextId = `run-${Date.now()}`;
    await fetch(`/api/flaky?key=${nextId}&reset=true`);
    setRunId(nextId);
    queryClient.removeQueries({ queryKey: ['flaky'] });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/query-poc"
            aria-label="Back to TanStack Query Suite"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-emerald-600"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Retry &amp; Exponential Backoff
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Configured with <code>retry: 2</code> (3 total attempts). Watch TanStack Query recover automatically without flashing an error UI.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Failure mode"
            value={mode}
            onChange={(e) => setMode(e.target.value as 'fail-twice' | 'always-fail')}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
          >
            <option value="fail-twice">Fail 2x, Succeed 3rd</option>
            <option value="always-fail">Always Fail (Exhaust Retries)</option>
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={exponential}
              onChange={(e) => setExponential(e.target.checked)}
              className="accent-emerald-600"
            />
            Exponential Backoff
          </label>

          <button
            type="button"
            onClick={restartTest}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            <Play className="w-3.5 h-3.5" /> Re-Run Test
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 flex flex-col items-center justify-center text-center space-y-5">
        {data ? (
          <div className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 p-6 rounded-2xl border border-emerald-200 dark:border-emerald-900 max-w-md w-full space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <h2 className="text-lg font-bold">Recovered Successfully</h2>
            <p className="text-sm">{data.message}</p>
            <p className="text-xs opacity-75">Completed on attempt #{data.currentAttempt}</p>
          </div>
        ) : isError ? (
          <div className="bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 p-6 rounded-2xl border border-rose-200 dark:border-rose-900 max-w-md w-full space-y-2">
            <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
            <h2 className="text-lg font-bold">Retries Exhausted (3/3 Failed)</h2>
            <p className="text-sm">{(error as Error).message}</p>
          </div>
        ) : (
          <div className="space-y-3">
            <RotateCcw className={`w-10 h-10 text-indigo-500 mx-auto ${isFetching ? 'animate-spin' : ''}`} />
            <h2 className="text-lg font-bold">Attempt #{failureCount + 1} of 3</h2>
            <p className="text-xs text-slate-500">
              {failureCount > 0
                ? `Previous attempt failed — waiting (${exponential ? 'exponential' : 'fixed'} backoff)…`
                : 'Executing initial request…'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
