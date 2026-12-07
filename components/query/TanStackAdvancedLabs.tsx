'use client';

import React, { Suspense, useState } from 'react';
import {
  QueryErrorResetBoundary,
  onlineManager,
  useMutation,
  useMutationState,
  useQueries,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { usersQueryOptions, userPostsQueryOptions } from '@/lib/query/queryOptions';
import { trackedFetch } from '@/lib/telemetry';
import { telemetryBus } from '@/lib/telemetry';
import { RefreshCw, ShieldAlert, Users, Wifi, WifiOff, XCircle, Zap } from 'lucide-react';

// ErrorBoundary for Suspense Lab
class QuerySectionErrorBoundary extends React.Component<
  { onReset: () => void; children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { onReset: () => void; children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="p-5 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 space-y-3">
          <div className="flex items-center gap-2 text-rose-700 dark:text-rose-200 font-bold text-sm">
            <ShieldAlert className="w-5 h-5" />
            Caught by ErrorBoundary + QueryErrorResetBoundary
          </div>
          <p className="text-xs text-rose-600 dark:text-rose-300">{this.state.error.message}</p>
          <button
            type="button"
            onClick={() => {
              this.props.onReset();
              this.setState({ error: null });
            }}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
          >
            Reset Query &amp; Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function SuspenseUsersPanel({ shouldFail }: { shouldFail: boolean }) {
  const { data } = useSuspenseQuery({
    queryKey: ['users', 'suspense', shouldFail],
    queryFn: async ({ signal }) => {
      const res = await trackedFetch(
        `/api/users${shouldFail ? '?fail=true&delay=450' : '?delay=450'}`,
        { signal },
        'TanStack Query',
        'useSuspenseQuery'
      );
      if (!res.ok) throw new Error('Simulated upstream 503 inside useSuspenseQuery');
      return res.json() as Promise<{ id: string; name: string; role: string }[]>;
    },
    retry: false,
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {data.slice(0, 4).map((u) => (
        <div
          key={u.id}
          className="px-3 py-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900 flex items-center justify-between text-xs"
        >
          <span className="font-semibold">{u.name}</span>
          <span className="text-emerald-700 dark:text-emerald-300">{u.role}</span>
        </div>
      ))}
    </div>
  );
}

// 3 independent widgets using `select`
function SelectAdminsWidget() {
  const { data: adminCount } = useQuery({
    ...usersQueryOptions(),
    select: (users) => users.filter((u) => u.role === 'Admin').length,
  });
  return (
    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
      <div className="text-[11px] text-slate-500">select: Admin Count</div>
      <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{adminCount ?? 0}</div>
    </div>
  );
}

function SelectDepartmentsWidget() {
  const { data: depts } = useQuery({
    ...usersQueryOptions(),
    select: (users) => Array.from(new Set(users.map((u) => u.department ?? 'Engineering'))).length,
  });
  return (
    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
      <div className="text-[11px] text-slate-500">select: Unique Depts</div>
      <div className="text-xl font-bold text-sky-600 dark:text-sky-400">{depts ?? 0}</div>
    </div>
  );
}

function SelectNewestWidget() {
  const { data: newest } = useQuery({
    ...usersQueryOptions(),
    select: (users) => users[0]?.name ?? '—',
  });
  return (
    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
      <div className="text-[11px] text-slate-500">select: Latest Member</div>
      <div className="text-sm font-bold truncate mt-1">{newest}</div>
    </div>
  );
}

export function DedupSelectParallelLab() {
  const queryClient = useQueryClient();
  const { data: users } = useQuery(usersQueryOptions());
  const [selectedIds, setSelectedIds] = useState<string[]>(['1', '2']);
  const [slowSearch, setSlowSearch] = useState('');

  // Dynamic Parallel useQueries + v5 `combine`
  const combinedPosts = useQueries({
    queries: selectedIds.map((id) => userPostsQueryOptions(id)),
    combine: (results) => ({
      posts: results.flatMap((r) => r.data?.posts ?? []),
      isPending: results.some((r) => r.isPending),
      isFetching: results.some((r) => r.isFetching),
      loadedCount: results.filter((r) => r.isSuccess).length,
    }),
  });

  // AbortSignal cancellation demo
  const {
    data: cancelableData,
    isFetching: cancelFetching,
    fetchStatus: cancelFetchStatus,
  } = useQuery({
    queryKey: ['users', 'cancellable-search', slowSearch],
    queryFn: async ({ signal }) => {
      const res = await trackedFetch(
        `/api/users?delay=1800&search=${encodeURIComponent(slowSearch)}`,
        { signal },
        'TanStack Query',
        `AbortSignal search="${slowSearch}"`
      );
      return res.json() as Promise<{ id: string; name: string }[]>;
    },
    enabled: slowSearch.length > 0,
  });

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. Deduplication + select */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-500" />
              <code>select</code> Memoization &amp; Request Deduplication
            </h3>
            <p className="text-xs text-slate-500">
              All 3 widgets share <code>queryKey: [&apos;users&apos;, &#123;&#125;]</code> with distinct <code>select</code> projections — refetching fires only 1 HTTP call.
            </p>
          </div>
          <button
            type="button"
            onClick={() => queryClient.invalidateQueries({ queryKey: ['users', {}] })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Invalidate Shared Query
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <SelectAdminsWidget />
          <SelectDepartmentsWidget />
          <SelectNewestWidget />
        </div>
      </div>

      {/* 2. Dynamic Parallel useQueries + combine */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-500" />
              Dynamic Parallel <code>useQueries</code> + <code>combine</code>
            </h3>
            <p className="text-xs text-slate-500">
              Select multiple authors to fire parallel requests and combine them into one derived array.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">
            {combinedPosts.loadedCount}/{selectedIds.length} streams loaded
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {users?.slice(0, 6).map((u) => (
            <label
              key={u.id}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                selectedIds.includes(u.id)
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-200'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <input
                type="checkbox"
                checked={selectedIds.includes(u.id)}
                onChange={() => toggleId(u.id)}
                className="accent-sky-600"
              />
              {u.name}
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {combinedPosts.isFetching && combinedPosts.posts.length === 0 ? (
            <div className="text-xs text-slate-400 py-4">Fetching parallel post streams…</div>
          ) : (
            combinedPosts.posts.map((post) => (
              <div key={`${post.id}-${post.title}`} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
                <div className="font-semibold text-slate-800 dark:text-slate-100">{post.title}</div>
                <div className="text-slate-400 mt-1">
                  {post.category} · {post.views.toLocaleString()} views
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 3. AbortSignal Cancellation */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <XCircle className="w-4 h-4 text-orange-500" />
              Automatic &amp; Manual <code>AbortSignal</code> Query Cancellation
            </h3>
            <p className="text-xs text-slate-500">
              Each request waits 1800ms. Typing rapidly aborts stale in-flight requests automatically, or click Cancel!
            </p>
          </div>
          {cancelFetching && (
            <button
              type="button"
              onClick={() =>
                queryClient.cancelQueries({ queryKey: ['users', 'cancellable-search'] })
              }
              className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold"
            >
              Cancel In-Flight Query
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <input
            type="search"
            value={slowSearch}
            onChange={(e) => setSlowSearch(e.target.value)}
            placeholder="Type e.g. Alice or Bob (1.8s simulated server latency)…"
            className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <span className="text-xs font-mono text-slate-500">
            fetchStatus: {cancelFetchStatus}
          </span>
        </div>

        {cancelableData && (
          <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
            Matched {cancelableData.length} user(s): {cancelableData.map((u) => u.name).join(', ') || 'None'}
          </div>
        )}
      </div>
    </div>
  );
}

export function SuspenseOfflineLab() {
  const [mountSuspense, setMountSuspense] = useState(false);
  const [shouldFail, setShouldFail] = useState(false);
  const [isOnline, setIsOnline] = useState(() => onlineManager.isOnline());

  const pendingMutations = useMutationState({
    filters: { status: 'pending' },
    select: (mutation) => mutation.state.variables as { name?: string } | undefined,
  });

  const queuedMutation = useMutation({
    mutationKey: ['offline-queued-user'],
    mutationFn: async (name: string) => {
      const res = await trackedFetch(
        '/api/users',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            email: `${name.toLowerCase().replace(/\s+/g, '.')}@offline.dev`,
            role: 'Editor',
          }),
        },
        'TanStack Query',
        'offline-queue-sync'
      );
      if (!res.ok) throw new Error('Failed');
      return res.json();
    },
    onSuccess: (_data, name) => {
      telemetryBus.pushToast({
        title: 'Offline Mutation Synced!',
        description: `Queued user "${name}" flushed to server.`,
        variant: 'success',
        engine: 'TanStack Query',
      });
    },
  });

  const toggleOffline = () => {
    const next = !isOnline;
    setIsOnline(next);
    onlineManager.setOnline(next);
    window.dispatchEvent(new Event(next ? 'online' : 'offline'));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Suspense + QueryErrorResetBoundary */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white">
              <code>useSuspenseQuery</code> + ErrorBoundary
            </h3>
            <p className="text-xs text-slate-500">
              Clean declarative loading &amp; error recovery using <code>QueryErrorResetBoundary</code>.
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={shouldFail}
              onChange={(e) => setShouldFail(e.target.checked)}
              className="accent-rose-600"
            />
            Simulate Error
          </label>
        </div>

        {!mountSuspense ? (
          <button
            type="button"
            onClick={() => setMountSuspense(true)}
            className="w-full py-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
          >
            Mount Suspense Boundary
          </button>
        ) : (
          <QueryErrorResetBoundary>
            {({ reset }) => (
              <QuerySectionErrorBoundary onReset={reset}>
                <Suspense
                  fallback={
                    <div className="p-6 text-center text-xs text-slate-500 animate-pulse border rounded-xl">
                      &lt;Suspense&gt; fallback active while fetching…
                    </div>
                  }
                >
                  <SuspenseUsersPanel shouldFail={shouldFail} />
                </Suspense>
              </QuerySectionErrorBoundary>
            )}
          </QueryErrorResetBoundary>
        )}
      </div>

      {/* Offline Queueing & Pause/Resume */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white">
              Offline Pause &amp; Mutation Queue (<code>onlineManager</code>)
            </h3>
            <p className="text-xs text-slate-500">
              Go offline, fire mutations (they pause &amp; queue), then restore online to auto-flush!
            </p>
          </div>
          <button
            type="button"
            onClick={toggleOffline}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
              isOnline
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                : 'border-rose-300 bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-200'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {isOnline ? 'Online' : 'Offline (Paused)'}
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => queuedMutation.mutate(`OfflineUser-${Math.floor(Math.random() * 90 + 10)}`)}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
          >
            Queue Add-User Mutation
          </button>
          <span className="text-xs font-mono self-center text-slate-500">
            Status: {queuedMutation.status} {queuedMutation.isPaused ? '(PAUSED)' : ''}
          </span>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 text-xs">
          <div className="font-semibold text-slate-600 dark:text-slate-300 mb-1">
            <code>useMutationState</code> Global Pending Queue: {pendingMutations.length}
          </div>
          {queuedMutation.isPaused && (
            <p className="text-amber-600 dark:text-amber-300">
              Mutation is paused in memory waiting for <code>onlineManager.setOnline(true)</code>.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
