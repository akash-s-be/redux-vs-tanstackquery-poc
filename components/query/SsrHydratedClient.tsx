'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usersQueryOptions } from '@/lib/query/queryOptions';
import { useAppDispatch, useAppSelector } from '@/lib/redux/store';
import { hydratePreloadedUsers, userEntitySelectors } from '@/lib/redux/userSlice';
import UserTable from '@/components/UserTable';
import { User } from '@/lib/types';
import { CheckCircle2, RefreshCw, Server } from 'lucide-react';

export default function SsrHydratedClient({
  serverUsers,
  renderedAt,
}: {
  serverUsers: User[];
  renderedAt: string;
}) {
  const dispatch = useAppDispatch();
  const reduxHydratedUsers = useAppSelector(userEntitySelectors.selectAll);

  // Hydrate Redux entity adapter from SSR payload
  useEffect(() => {
    if (reduxHydratedUsers.length === 0) {
      dispatch(hydratePreloadedUsers(serverUsers));
    }
  }, [dispatch, reduxHydratedUsers.length, serverUsers]);

  // TanStack Query reads directly from HydrationBoundary dehydrated cache (zero client spinner!)
  const { data: tqUsers, isLoading, isFetching, dataUpdatedAt } = useQuery({
    ...usersQueryOptions(),
    staleTime: 30_000,
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-sky-200 dark:border-sky-900/70 bg-gradient-to-r from-sky-50 via-white to-indigo-50 dark:from-sky-950/30 dark:via-slate-900 dark:to-indigo-950/20 p-6 space-y-2">
        <div className="flex items-center gap-2 text-sky-700 dark:text-sky-300 text-xs font-bold uppercase tracking-wider">
          <Server className="w-4 h-4" /> Next.js 16 App Router Server Prefetch + Hydration
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          SSR Dehydration &amp; Store Hydration Lab
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          This Server Component prefetched users into a server <code>QueryClient</code>, serialized it with <code>dehydrate()</code>, and hydrated the client via <code>&lt;HydrationBoundary&gt;</code> — zero client loading spinner on initial SSR HTML!
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-white dark:bg-slate-900 p-4 space-y-1 text-xs">
          <div className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> TanStack Query HydrationBoundary
          </div>
          <p className="text-slate-600 dark:text-slate-400">
            Server rendered at: <code>{renderedAt}</code> · Client cache updatedAt:{' '}
            <code>{dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString() : 'hydrated'}</code>
          </p>
          <p className="text-slate-500">
            <code>isLoading</code>: <strong>{String(isLoading)}</strong> · <code>isFetching</code>:{' '}
            <strong>{String(isFetching)}</strong>
            {isFetching && <RefreshCw className="w-3 h-3 inline ml-1 animate-spin" />}
          </p>
        </div>

        <div className="rounded-xl border border-purple-200 dark:border-purple-900 bg-white dark:bg-slate-900 p-4 space-y-1 text-xs">
          <div className="font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Redux EntityAdapter Preloaded Hydration
          </div>
          <p className="text-slate-600 dark:text-slate-400">
            Hydrated <strong>{reduxHydratedUsers.length}</strong> normalized entities directly into <code>usersAdapter</code> via <code>hydratePreloadedUsers</code>.
          </p>
        </div>
      </div>

      <UserTable users={tqUsers} isLoading={isLoading} caption="SSR hydrated users directory" />
    </div>
  );
}
