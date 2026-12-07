'use client';

import { useState } from 'react';
import Link from 'next/link';
import ArenaComparison from '@/components/ArenaComparison';
import {
  ArrowRight,
  Check,
  Database,
  FlaskConical,
  Minus,
  Server,
  Sparkles,
  Zap,
} from 'lucide-react';

interface MatrixRow {
  feature: string;
  category: 'Client State' | 'Server Cache' | 'Advanced Patterns';
  reduxCore: string;
  rtkQuery: string;
  tanstack: string;
  demoHref: string;
}

const MATRIX_ROWS: MatrixRow[] = [
  {
    feature: 'Synchronous Client State & Reducers',
    category: 'Client State',
    reduxCore: 'Native (createSlice + Immer + prepare)',
    rtkQuery: 'Store-integrated',
    tanstack: 'Out of scope (use React/Zustand)',
    demoHref: '/redux-poc',
  },
  {
    feature: 'Normalized Entity Store',
    category: 'Client State',
    reduxCore: 'createEntityAdapter + sortComparer',
    rtkQuery: 'Document cache (or adapter transform)',
    tanstack: 'Document cache by queryKey',
    demoHref: '/redux-poc',
  },
  {
    feature: 'Memoized Derived Selectors',
    category: 'Client State',
    reduxCore: 'createSelector (Reselect)',
    rtkQuery: 'selectFromResult',
    tanstack: 'select + Structural Sharing',
    demoHref: '/query-poc',
  },
  {
    feature: 'Reactive Side-Effects & Debounce',
    category: 'Client State',
    reduxCore: 'createListenerMiddleware',
    rtkQuery: 'onQueryStarted / matchers',
    tanstack: 'Mutation callbacks + cache listeners',
    demoHref: '/redux-poc',
  },
  {
    feature: 'Deterministic Undo / Redo & Time-Travel',
    category: 'Client State',
    reduxCore: 'Action history & snapshot jump',
    rtkQuery: 'Via Redux DevTools',
    tanstack: 'Cache state inspector only',
    demoHref: '/redux-poc',
  },
  {
    feature: 'Request Deduplication',
    category: 'Server Cache',
    reduxCore: 'Manual (thunk condition)',
    rtkQuery: 'Automatic by endpoint + arg',
    tanstack: 'Automatic by queryKey',
    demoHref: '/',
  },
  {
    feature: 'Stale-While-Revalidate & GC',
    category: 'Server Cache',
    reduxCore: 'Manual timestamps',
    rtkQuery: 'keepUnusedDataFor',
    tanstack: 'staleTime + gcTime',
    demoHref: '/query-poc',
  },
  {
    feature: 'Optimistic Updates + Rollback',
    category: 'Server Cache',
    reduxCore: 'Manual snapshot + revert',
    rtkQuery: 'onQueryStarted + patchResult.undo()',
    tanstack: 'onMutate + context rollback',
    demoHref: '/query-poc',
  },
  {
    feature: 'Focus & Reconnect Refetching',
    category: 'Server Cache',
    reduxCore: 'Manual window listeners',
    rtkQuery: 'setupListeners + refetchOnFocus',
    tanstack: 'Built-in focusManager / onlineManager',
    demoHref: '/query-poc',
  },
  {
    feature: 'Offline Pause & Queue Resume',
    category: 'Server Cache',
    reduxCore: 'Manual middleware queue',
    rtkQuery: 'Manual retry/middleware',
    tanstack: 'Native networkMode + fetchStatus: paused',
    demoHref: '/query-poc',
  },
  {
    feature: 'Pagination & Keep Previous Data',
    category: 'Advanced Patterns',
    reduxCore: 'Manual page slice',
    rtkQuery: 'Page arg caching + keepUnusedDataFor',
    tanstack: 'placeholderData: keepPreviousData',
    demoHref: '/query-poc/pagination',
  },
  {
    feature: 'Infinite / Bi-directional Queries',
    category: 'Advanced Patterns',
    reduxCore: 'Manual array concat',
    rtkQuery: 'builder.infiniteQuery (RTK v2.6+)',
    tanstack: 'useInfiniteQuery + maxPages + prev/next',
    demoHref: '/query-poc/infinite',
  },
  {
    feature: 'Dependent & Parallel Queries',
    category: 'Advanced Patterns',
    reduxCore: 'Manual thunk chaining',
    rtkQuery: 'skip / skipToken',
    tanstack: 'enabled + useQueries (combine)',
    demoHref: '/query-poc/dependent',
  },
  {
    feature: 'Streaming / Live Cache Patching',
    category: 'Advanced Patterns',
    reduxCore: 'Thunk / WebSocket middleware',
    rtkQuery: 'onCacheEntryAdded + updateCachedData',
    tanstack: 'setQueryData / polling / stream',
    demoHref: '/redux-poc',
  },
  {
    feature: 'Automatic Retry & Exponential Backoff',
    category: 'Advanced Patterns',
    reduxCore: 'Manual loop in thunk',
    rtkQuery: 'retry() baseQuery wrapper',
    tanstack: 'Built-in retry + retryDelay',
    demoHref: '/query-poc/retry',
  },
  {
    feature: 'AbortSignal Cancellation',
    category: 'Advanced Patterns',
    reduxCore: 'thunkAPI.signal + abort()',
    rtkQuery: 'promise.abort()',
    tanstack: 'queryFn({ signal }) + cancelQueries',
    demoHref: '/query-poc',
  },
  {
    feature: 'Prefetching & Seeded Detail Cache',
    category: 'Advanced Patterns',
    reduxCore: 'Manual dispatch on hover',
    rtkQuery: 'usePrefetch hook',
    tanstack: 'prefetchQuery + initialDataUpdatedAt',
    demoHref: '/query-poc/prefetching',
  },
  {
    feature: 'React Suspense & SSR Hydration',
    category: 'Advanced Patterns',
    reduxCore: 'Manual preloadedState',
    rtkQuery: 'extractRehydrationInfo',
    tanstack: 'useSuspenseQuery + dehydrate/HydrationBoundary',
    demoHref: '/ssr-hydration',
  },
];

export default function CommandCenterPage() {
  const [filter, setFilter] = useState<'All' | 'Client State' | 'Server Cache' | 'Advanced Patterns'>('All');

  const visibleRows =
    filter === 'All' ? MATRIX_ROWS : MATRIX_ROWS.filter((r) => r.category === filter);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-white via-indigo-50/40 to-emerald-50/40 dark:from-slate-900 dark:via-indigo-950/30 dark:to-emerald-950/20 p-8 shadow-sm">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Full-Spectrum State & Server-Cache Architecture POC
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Redux Toolkit &amp; RTK Query vs. TanStack Query v5
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-base leading-relaxed">
            Explore every real-world feature of <strong>Redux Core</strong> (EntityAdapter, Reselect, Listener Middleware, Time-Travel Undo/Redo), <strong>RTK Query</strong> (Granular Tags, Optimistic Undo, Streaming <code>onCacheEntryAdded</code>, <code>infiniteQuery</code>, <code>injectEndpoints</code>), and <strong>TanStack Query v5</strong> (SWR, <code>useQueries</code>, Suspense, Offline Queueing, Cancellation, SSR Hydration).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
          <Link
            href="/redux-poc"
            className="group rounded-2xl border border-purple-200 dark:border-purple-900/70 bg-white/80 dark:bg-slate-950/70 p-4 hover:border-purple-400 transition-all shadow-sm"
          >
            <div className="flex items-center justify-between mb-2">
              <Database className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="font-bold text-slate-900 dark:text-white">Redux &amp; RTK Suite</div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Thunks, EntityAdapter, Undo/Redo, Listeners, &amp; full RTK Query labs.
            </p>
          </Link>

          <Link
            href="/query-poc"
            className="group rounded-2xl border border-emerald-200 dark:border-emerald-900/70 bg-white/80 dark:bg-slate-950/70 p-4 hover:border-emerald-400 transition-all shadow-sm"
          >
            <div className="flex items-center justify-between mb-2">
              <Zap className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="font-bold text-slate-900 dark:text-white">TanStack Query v5</div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Deduplication, <code>select</code>, Parallel, Cancellation, Offline &amp; Suspense.
            </p>
          </Link>

          <Link
            href="/ssr-hydration"
            className="group rounded-2xl border border-sky-200 dark:border-sky-900/70 bg-white/80 dark:bg-slate-950/70 p-4 hover:border-sky-400 transition-all shadow-sm"
          >
            <div className="flex items-center justify-between mb-2">
              <Server className="w-5 h-5 text-sky-600 dark:text-sky-400" />
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="font-bold text-slate-900 dark:text-white">Next.js SSR Hydration</div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Server prefetch + <code>dehydrate</code> + <code>HydrationBoundary</code> &amp; Redux preload.
            </p>
          </Link>

          <Link
            href="/sample-poc"
            className="group rounded-2xl border border-amber-200 dark:border-amber-900/70 bg-white/80 dark:bg-slate-950/70 p-4 hover:border-amber-400 transition-all shadow-sm"
          >
            <div className="flex items-center justify-between mb-2">
              <FlaskConical className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="font-bold text-slate-900 dark:text-white">Naive useEffect</div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Baseline anti-pattern showing race conditions, waterfalls &amp; zero caching.
            </p>
          </Link>
        </div>
      </section>

      {/* Live 4-Engine Race Arena */}
      <ArenaComparison />

      {/* Feature Matrix */}
      <section
        aria-labelledby="matrix-heading"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 id="matrix-heading" className="text-xl font-bold text-slate-900 dark:text-white">
              Complete Capability Coverage Matrix
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Every capability listed below has a live working implementation in this POC.
            </p>
          </div>

          <div role="group" aria-label="Filter capabilities" className="flex flex-wrap gap-1.5">
            {(['All', 'Client State', 'Server Cache', 'Advanced Patterns'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  filter === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="table-scroll-region rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-sm text-left border-separate border-spacing-0">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-xs uppercase text-slate-500 dark:text-slate-300">
              <tr>
                <th scope="col" className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">Capability</th>
                <th scope="col" className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">Redux Toolkit Core</th>
                <th scope="col" className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">RTK Query</th>
                <th scope="col" className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">TanStack Query v5</th>
                <th scope="col" className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 text-right">Lab</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleRows.map((row) => (
                <tr key={row.feature} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <th scope="row" className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                    <div>{row.feature}</div>
                    <span className="text-[10px] font-normal text-slate-400">{row.category}</span>
                  </th>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">{row.reduxCore}</td>
                  <td className="px-4 py-3 text-xs text-purple-700 dark:text-purple-300 font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5 shrink-0" /> {row.rtkQuery}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                    <span className="inline-flex items-center gap-1">
                      {row.tanstack.startsWith('Out of scope') ? (
                        <Minus className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      ) : (
                        <Check className="w-3.5 h-3.5 shrink-0" />
                      )}
                      {row.tanstack}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <Link
                      href={row.demoHref}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900"
                    >
                      Open <ArrowRight className="w-3 h-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
