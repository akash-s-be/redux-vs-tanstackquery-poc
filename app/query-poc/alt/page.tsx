'use client';

import Link from 'next/link';
import { useQuery, useMutationState } from '@tanstack/react-query';
import { usersQueryOptions } from '@/lib/query/queryOptions';
import UserTable from '@/components/UserTable';
import { ArrowLeft, RefreshCw } from 'lucide-react';

export default function QueryAltPage() {
  const { data: users, isLoading, isFetching, isStale } = useQuery({
    ...usersQueryOptions(),
    staleTime: 0,
  });

  const allMutations = useMutationState({
    select: (m) => ({
      key: m.options.mutationKey?.[0] ?? 'mutation',
      status: m.state.status,
    }),
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-2">
        <div className="flex items-center gap-3">
          <Link
            href="/query-poc"
            aria-label="Back to TanStack Query Suite"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-emerald-600"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            TanStack Query Cross-Route Cache
            {isFetching && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                <RefreshCw className="w-3 h-3 animate-spin" /> Background Revalidating
              </span>
            )}
          </h1>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Rendered <strong>instantly from cache</strong> (<code>isLoading: false</code>) while silently refreshing in the background because <code>staleTime: 0</code> (currently {isStale ? 'stale' : 'fresh'}). Total recorded mutations in cache: <strong>{allMutations.length}</strong>.
        </p>
      </div>

      <UserTable users={users} isLoading={isLoading} caption="TanStack Query cross-route users table" />
    </div>
  );
}
