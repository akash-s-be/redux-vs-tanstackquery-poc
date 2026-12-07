'use client';

import { useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { useGetUsersQuery } from '@/lib/redux/apiSlice';
import {
  useGetPaginatedUsersQuery,
  useGetInfiniteUsersInfiniteQuery,
  useGetUserPostsQuery,
  useGetUserProjectsQuery,
  useGetHeavyDashboardQuery,
  useGetFlakyRtkQuery,
  useExtendedPrefetch,
} from '@/lib/redux/extendedApi';
import UserTable from '@/components/UserTable';
import {
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MousePointer2,
  Network,
  RotateCcw,
  Zap,
} from 'lucide-react';

export default function RtkAdvancedLab() {
  // 1. Pagination state
  const [page, setPage] = useState(1);
  const { data: pagedData, isLoading: pagedLoading, isFetching: pagedFetching } =
    useGetPaginatedUsersQuery({ page, limit: 5 });

  // 2. RTK Query native Infinite Query
  const {
    data: infiniteData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: infLoading,
  } = useGetInfiniteUsersInfiniteQuery({ role: 'All' });
  const infiniteUsers = infiniteData?.pages.flatMap((p) => p.data) ?? [];

  // 3. Dependent & Parallel queries via skipToken
  const { data: users } = useGetUsersQuery();
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const { data: postsData, isFetching: postsFetching } = useGetUserPostsQuery(
    selectedUserId ? selectedUserId : skipToken
  );
  const { data: projectsData, isFetching: projectsFetching } = useGetUserProjectsQuery(
    selectedUserId ? selectedUserId : skipToken
  );

  // 4. Prefetch hook + heavy dashboard
  const prefetchDashboard = useExtendedPrefetch('getHeavyDashboard');
  const [showDashboard, setShowDashboard] = useState(false);
  const { data: dashData, isFetching: dashFetching } = useGetHeavyDashboardQuery(undefined, {
    skip: !showDashboard,
  });

  // 5. Retry baseQuery wrapper
  const [flakyRunKey, setFlakyRunKey] = useState<string | null>(null);
  const {
    data: flakyData,
    error: flakyError,
    isFetching: flakyFetching,
  } = useGetFlakyRtkQuery(
    flakyRunKey ? { key: flakyRunKey, mode: 'fail-twice' } : skipToken
  );

  const startFlakyTest = async () => {
    const key = `rtk-${Date.now()}`;
    await fetch(`/api/flaky?key=${key}&reset=true`);
    setFlakyRunKey(key);
  };

  return (
    <div className="space-y-8">
      {/* Section A: Pagination + Infinite Query */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white">
                RTK Query Paginated Cache
              </h3>
              <p className="text-xs text-slate-500">
                Caches each page arg for 60s (<code>keepUnusedDataFor</code>). Revisiting page 1 is instant.
              </p>
            </div>
            {pagedFetching && !pagedLoading && (
              <span className="text-xs text-purple-600 font-medium">Refreshing…</span>
            )}
          </div>

          <UserTable
            users={pagedData?.data}
            isLoading={pagedLoading}
            caption="RTK Query paginated directory"
          />

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-slate-500">
              Page {page} of {pagedData?.totalPages ?? '?'}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={!pagedData?.nextId}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold disabled:opacity-40"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white">
              RTK Query <code>builder.infiniteQuery</code> (v2.6+)
            </h3>
            <p className="text-xs text-slate-500">
              Uses <code>useGetInfiniteUsersInfiniteQuery</code> with <code>maxPages: 5</code> sliding window.
            </p>
          </div>

          <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {infLoading ? (
              <div className="p-8 text-center text-xs text-slate-500">Loading initial page…</div>
            ) : (
              infiniteUsers.map((u) => (
                <div key={u.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-slate-800 dark:text-slate-100">{u.name}</div>
                    <div className="text-slate-400">{u.email}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-medium">
                    {u.role}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Loaded {infiniteUsers.length} users ({infiniteData?.pages.length ?? 0} pages)
            </span>
            <button
              type="button"
              disabled={!hasNextPage || isFetchingNextPage}
              onClick={() => fetchNextPage()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold disabled:opacity-40"
            >
              {isFetchingNextPage && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {hasNextPage ? 'Load Next Page' : 'End of List'}
            </button>
          </div>
        </div>
      </div>

      {/* Section B: Dependent skipToken + Parallel Queries */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Network className="w-4 h-4 text-purple-500" />
              Dependent &amp; Parallel Queries with <code>skipToken</code>
            </h3>
            <p className="text-xs text-slate-500">
              Both Posts and Projects hooks stay paused via <code>skipToken</code> until an author is selected, then execute in parallel.
            </p>
          </div>

          <select
            aria-label="Select user for dependent RTK queries"
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          >
            <option value="">-- Select a user (skipToken active) --</option>
            {users?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.role})
              </option>
            ))}
          </select>
        </div>

        {selectedUserId && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-4 space-y-2">
              <div className="text-xs font-bold uppercase text-slate-500">
                Posts {postsFetching ? '(Fetching…)' : ''}
              </div>
              {postsData?.posts.map((p) => (
                <div key={p.id} className="text-sm p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <div className="font-medium">{p.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {p.views.toLocaleString()} views · {p.likes} likes
                  </div>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-4 space-y-2">
              <div className="text-xs font-bold uppercase text-slate-500">
                Projects {projectsFetching ? '(Fetching…)' : ''}
              </div>
              {projectsData?.projects.map((proj) => (
                <div key={proj.id} className="text-sm p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{proj.name}</div>
                    <div className="text-xs text-slate-400">Progress: {proj.progress}%</div>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                    {proj.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Section C: Prefetch + Retry Wrapper */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-500" />
            RTK Query <code>usePrefetch</code>
          </h3>
          <p className="text-xs text-slate-500">
            Hover the button to fire <code>prefetchDashboard()</code> before clicking.
          </p>

          {!showDashboard ? (
            <button
              type="button"
              onMouseEnter={() => prefetchDashboard()}
              onClick={() => setShowDashboard(true)}
              className="w-full py-6 rounded-xl border-2 border-dashed border-purple-300 dark:border-purple-800 hover:bg-purple-50/50 dark:hover:bg-purple-950/30 flex flex-col items-center gap-2 text-sm font-semibold text-purple-700 dark:text-purple-300 transition-colors"
            >
              <MousePointer2 className="w-5 h-5" />
              Hover to Prefetch, Click to Render Heavy Dashboard
            </button>
          ) : dashFetching && !dashData ? (
            <div className="p-6 text-center text-xs text-slate-500">Loading Heavy Dashboard…</div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <div className="text-xs text-slate-500 flex items-center gap-1">
                  <BarChart3 className="w-3.5 h-3.5" /> Revenue
                </div>
                <div className="text-lg font-bold mt-1">{dashData?.metrics.revenue}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <div className="text-xs text-slate-500">Active Users</div>
                <div className="text-lg font-bold mt-1">{dashData?.metrics.activeUsers}</div>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-sky-500" />
            RTK Query <code>retry()</code> BaseQuery
          </h3>
          <p className="text-xs text-slate-500">
            <code>getFlakyRtk</code> sets <code>extraOptions: &#123; maxRetries: 2 &#125;</code> so RTK automatically retries transient 500s.
          </p>

          <button
            type="button"
            onClick={startFlakyTest}
            disabled={flakyFetching}
            className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold disabled:opacity-50"
          >
            {flakyFetching ? 'Retrying in background…' : 'Trigger Flaky Endpoint (Fails 2x, Succeeds 3rd)'}
          </button>

          {flakyData && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{flakyData.message} (Recovered on attempt #{flakyData.currentAttempt})</span>
            </div>
          )}
          {flakyError && !flakyFetching && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-xs text-rose-700 dark:text-rose-200">
              Retries exhausted.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
