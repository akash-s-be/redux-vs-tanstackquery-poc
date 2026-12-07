'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useInfiniteQuery } from '@tanstack/react-query';
import { infiniteUsersQueryOptions } from '@/lib/query/queryOptions';
import UserTable from '@/components/UserTable';
import { ArrowLeft, ArrowUp, Loader2 } from 'lucide-react';

export default function InfiniteQueryPage() {
  const [autoScroll, setAutoScroll] = useState(false);
  const [useMaxPages, setUseMaxPages] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const {
    data,
    fetchNextPage,
    fetchPreviousPage,
    hasNextPage,
    hasPreviousPage,
    isFetchingNextPage,
    isFetchingPreviousPage,
    status,
  } = useInfiniteQuery(
    infiniteUsersQueryOptions({
      role: 'All',
      maxPages: useMaxPages ? 3 : undefined,
    })
  );

  useEffect(() => {
    if (!autoScroll || !hasNextPage || isFetchingNextPage) return;
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          fetchNextPage();
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [autoScroll, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const allUsers = data ? data.pages.flatMap((p) => p.data) : [];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
              Bi-Directional Infinite Queries + <code>maxPages</code>
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Supports <code>getPreviousPageParam</code>, <code>maxPages: 3</code> sliding memory window, and optional <code>IntersectionObserver</code> auto-load.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-xs font-semibold">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
              className="accent-emerald-600"
            />
            Auto-load via IntersectionObserver
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={useMaxPages}
              onChange={(e) => setUseMaxPages(e.target.checked)}
              className="accent-indigo-600"
            />
            Limit cache to maxPages: 3
          </label>
        </div>
      </div>

      {hasPreviousPage && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => fetchPreviousPage()}
            disabled={isFetchingPreviousPage}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            {isFetchingPreviousPage ? 'Loading earlier page…' : 'Load Previous Evicted Page'}
          </button>
        </div>
      )}

      <UserTable users={allUsers} isLoading={status === 'pending'} caption="Infinite query users table" />

      <div ref={sentinelRef} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <span className="text-xs text-slate-500 font-mono">
          Pages in memory: {data?.pages.length ?? 0} · Rendered rows: {allUsers.length}
        </span>
        <button
          type="button"
          onClick={() => fetchNextPage()}
          disabled={!hasNextPage || isFetchingNextPage}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-40"
        >
          {isFetchingNextPage ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Loading more…
            </>
          ) : hasNextPage ? (
            'Load More Users'
          ) : (
            'All Users Loaded'
          )}
        </button>
      </div>
    </div>
  );
}
