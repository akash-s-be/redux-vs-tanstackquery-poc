'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { paginatedUsersQueryOptions } from '@/lib/query/queryOptions';
import UserTable from '@/components/UserTable';
import { ArrowLeft, ChevronLeft, ChevronRight, Zap } from 'lucide-react';

export default function PaginationPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [role, setRole] = useState('All');
  const [prefetchNext, setPrefetchNext] = useState(true);
  const limit = 6;

  const { data, isLoading, isFetching, isPlaceholderData } = useQuery(
    paginatedUsersQueryOptions({ page, limit, role })
  );

  // Proactively prefetch page + 1 so Next clicks are instantaneous!
  useEffect(() => {
    if (prefetchNext && data?.nextId) {
      queryClient.prefetchQuery(
        paginatedUsersQueryOptions({ page: data.nextId, limit, role })
      );
    }
  }, [prefetchNext, data?.nextId, limit, role, queryClient]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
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
                Pagination with <code>keepPreviousData</code> + Next-Page Prefetch
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Retains previous rows cleanly while fetching and optionally prefetches <code>page + 1</code> in the background.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={prefetchNext}
                onChange={(e) => setPrefetchNext(e.target.checked)}
                className="accent-emerald-600"
              />
              <Zap className="w-3.5 h-3.5 text-emerald-500" />
              Prefetch Next Page
            </label>
            <select
              aria-label="Filter role"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
            >
              <option value="All">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="Editor">Editor</option>
              <option value="Viewer">Viewer</option>
              <option value="User">User</option>
            </select>
          </div>
        </div>
      </div>

      <div className={`transition-opacity duration-200 ${isPlaceholderData && isFetching ? 'opacity-60' : 'opacity-100'}`}>
        <UserTable users={data?.data} isLoading={isLoading} caption="Paginated users table" />
      </div>

      <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <span className="text-sm text-slate-600 dark:text-slate-400">
          Page {page} of {data?.totalPages ?? '?'} ({data?.totalCount ?? 0} total)
          {isPlaceholderData ? ' · showing placeholderData' : ''}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
          <button
            type="button"
            disabled={!data?.nextId || isPlaceholderData}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium disabled:opacity-40"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
