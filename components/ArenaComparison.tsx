'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usersQueryOptions } from '@/lib/query/queryOptions';
import { useGetUsersQuery, userApi } from '@/lib/redux/apiSlice';
import { useAppDispatch, useAppSelector } from '@/lib/redux/store';
import { fetchUsers, recordDedupBlocked, userEntitySelectors } from '@/lib/redux/userSlice';
import { trackedFetch } from '@/lib/telemetry';
import { User } from '@/lib/types';
import { Play, RotateCcw, Layers, Zap, Database, AlertTriangle, CheckCircle2 } from 'lucide-react';

function RawEffectSubscriber({ label, onFetched }: { label: string; onFetched: () => void }) {
  const [count, setCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    trackedFetch('/api/users?delay=500', undefined, 'Raw useEffect', label)
      .then((r) => r.json())
      .then((data: User[]) => {
        if (!active) return;
        setCount(data.length);
        setLoading(false);
        onFetched();
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label]);

  return (
    <div className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900">
      <span>{label}</span>
      <span className="font-mono">{loading ? 'fetching…' : `${count} users`}</span>
    </div>
  );
}

function ThunkSubscriber({ label }: { label: string }) {
  const dispatch = useAppDispatch();
  const count = useAppSelector(userEntitySelectors.selectTotal);
  const isLoading = useAppSelector((s) => s.users.isLoading);

  useEffect(() => {
    const promise = dispatch(fetchUsers({ delayMs: 500 }));
    promise.then((res) => {
      if ('condition' in res.meta && res.meta.condition) {
        dispatch(recordDedupBlocked());
      }
    });
  }, [dispatch]);

  return (
    <div className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900">
      <span>{label}</span>
      <span className="font-mono">{isLoading ? 'loading…' : `${count} entities`}</span>
    </div>
  );
}

function RtkqSubscriber({ label }: { label: string }) {
  const { count, isFetching } = useGetUsersQuery(undefined, {
    selectFromResult: ({ data, isFetching }) => ({
      count: data?.length ?? 0,
      isFetching,
    }),
  });

  return (
    <div className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200/70 dark:border-purple-900">
      <span>{label}</span>
      <span className="font-mono">{isFetching ? 'syncing…' : `${count} cached`}</span>
    </div>
  );
}

function TanStackSubscriber({ label }: { label: string }) {
  const { data: count, isFetching } = useQuery({
    ...usersQueryOptions(),
    select: (users) => users.length,
  });

  return (
    <div className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900">
      <span>{label}</span>
      <span className="font-mono">{isFetching ? 'syncing…' : `${count ?? 0} cached`}</span>
    </div>
  );
}

export default function ArenaComparison() {
  const [mounted, setMounted] = useState(false);
  const [round, setRound] = useState(0);
  const [rawHits, setRawHits] = useState(0);

  const queryClient = useQueryClient();
  const dispatch = useAppDispatch();
  const { fetchCount, dedupBlockedCount } = useAppSelector((s) => s.users);

  const runMountRace = () => {
    setRawHits(0);
    setRound((r) => r + 1);
    setMounted(true);
  };

  const resetAllCaches = () => {
    setMounted(false);
    setRawHits(0);
    queryClient.removeQueries({ queryKey: ['users'] });
    dispatch(userApi.util.resetApiState());
  };

  return (
    <section
      aria-labelledby="arena-heading"
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 id="arena-heading" className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-500" />
            Live 4-Engine Request Deduplication & Cache Arena
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Mount <strong>3 independent widget subscribers</strong> per engine simultaneously. Open the <strong>Observatory</strong> dock below to verify real HTTP counts!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={runMountRace}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Play className="w-4 h-4" />
            {mounted ? `Remount Subscribers (Round ${round + 1})` : 'Mount 3x Subscribers'}
          </button>
          {mounted && (
            <button
              type="button"
              onClick={() => setMounted(false)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Unmount
            </button>
          )}
          <button
            type="button"
            onClick={resetAllCaches}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Caches
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* 1. Naive useEffect */}
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/70 p-4 space-y-3 bg-amber-50/30 dark:bg-amber-950/10">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-sm flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4" /> Raw useEffect
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200">
              {rawHits} HTTP calls
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            No deduplication or cache: 3 widgets fire 3 duplicate network requests every mount.
          </p>
          <div className="space-y-1.5 min-h-[96px]">
            {mounted ? (
              <div key={`raw-${round}`} className="space-y-1.5">
                <RawEffectSubscriber label="Widget A" onFetched={() => setRawHits((n) => n + 1)} />
                <RawEffectSubscriber label="Widget B" onFetched={() => setRawHits((n) => n + 1)} />
                <RawEffectSubscriber label="Widget C" onFetched={() => setRawHits((n) => n + 1)} />
              </div>
            ) : (
              <div className="text-xs text-slate-400 italic py-6 text-center">Unmounted</div>
            )}
          </div>
        </div>

        {/* 2. Redux Thunk + condition */}
        <div className="rounded-xl border border-blue-200 dark:border-blue-900/70 p-4 space-y-3 bg-blue-50/30 dark:bg-blue-950/10">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-sm flex items-center gap-1.5 text-blue-800 dark:text-blue-300">
              <Database className="w-4 h-4" /> Redux Thunk
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-200">
              {fetchCount} fetches / {dedupBlockedCount} blocked
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            <code>condition</code> blocks concurrent duplicates, but remounts still need manual staleness logic.
          </p>
          <div className="space-y-1.5 min-h-[96px]">
            {mounted ? (
              <div key={`thunk-${round}`} className="space-y-1.5">
                <ThunkSubscriber label="Widget A" />
                <ThunkSubscriber label="Widget B" />
                <ThunkSubscriber label="Widget C" />
              </div>
            ) : (
              <div className="text-xs text-slate-400 italic py-6 text-center">Unmounted</div>
            )}
          </div>
        </div>

        {/* 3. RTK Query */}
        <div className="rounded-xl border border-purple-200 dark:border-purple-900/70 p-4 space-y-3 bg-purple-50/30 dark:bg-purple-950/10">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-sm flex items-center gap-1.5 text-purple-800 dark:text-purple-300">
              <CheckCircle2 className="w-4 h-4" /> RTK Query
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-200">
              1 shared sub
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Auto-deduplicates to 1 request, slices state with <code>selectFromResult</code>, and caches 60s.
          </p>
          <div className="space-y-1.5 min-h-[96px]">
            {mounted ? (
              <div key={`rtkq-${round}`} className="space-y-1.5">
                <RtkqSubscriber label="Widget A" />
                <RtkqSubscriber label="Widget B" />
                <RtkqSubscriber label="Widget C" />
              </div>
            ) : (
              <div className="text-xs text-slate-400 italic py-6 text-center">Unmounted</div>
            )}
          </div>
        </div>

        {/* 4. TanStack Query */}
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/70 p-4 space-y-3 bg-emerald-50/30 dark:bg-emerald-950/10">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-sm flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300">
              <Zap className="w-4 h-4" /> TanStack Query
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200">
              1 shared query
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Deduplicates by <code>queryKey</code>, transforms via <code>select</code>, and serves instant SWR cache.
          </p>
          <div className="space-y-1.5 min-h-[96px]">
            {mounted ? (
              <div key={`tq-${round}`} className="space-y-1.5">
                <TanStackSubscriber label="Widget A" />
                <TanStackSubscriber label="Widget B" />
                <TanStackSubscriber label="Widget C" />
              </div>
            ) : (
              <div className="text-xs text-slate-400 italic py-6 text-center">Unmounted</div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
