'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { heavyDashboardQueryOptions } from '@/lib/query/queryOptions';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Clock,
  MousePointer2,
  Percent,
  Users,
  XCircle,
  Zap,
} from 'lucide-react';

export default function PrefetchingPage() {
  const queryClient = useQueryClient();
  const [showData, setShowData] = useState(false);

  const { data, isLoading, dataUpdatedAt } = useQuery({
    ...heavyDashboardQueryOptions(),
    enabled: showData,
    staleTime: 30_000,
  });

  const handlePrefetch = () => {
    queryClient.prefetchQuery({
      ...heavyDashboardQueryOptions(),
      staleTime: 30_000,
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex items-center justify-between gap-4">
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
              Hover Prefetching (<code>prefetchQuery</code>)
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Hovering warms the 1.2s Heavy Dashboard cache ahead of navigation so clicking renders instantaneously.
            </p>
          </div>
        </div>
        {showData && (
          <button
            type="button"
            onClick={() => {
              queryClient.removeQueries({ queryKey: ['heavy-dashboard'] });
              setShowData(false);
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
          >
            Reset &amp; Evict Cache
          </button>
        )}
      </div>

      {!showData ? (
        <div
          onMouseEnter={handlePrefetch}
          className="rounded-2xl border-2 border-dashed border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 p-12 flex flex-col items-center justify-center text-center space-y-5"
        >
          <div className="p-4 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
            <MousePointer2 className="w-8 h-8 animate-bounce" />
          </div>
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">
              Hover this card to fire <code>queryClient.prefetchQuery()</code>
            </h2>
            <button
              type="button"
              onClick={() => setShowData(true)}
              className="px-7 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-md"
            >
              Open Heavy Dashboard
            </button>
          </div>
        </div>
      ) : isLoading ? (
        <div className="p-12 text-center text-sm text-slate-500">Loading Heavy Dashboard…</div>
      ) : (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200 text-sm flex items-center gap-2">
            <Zap className="w-4 h-4 shrink-0" />
            Rendered from cache (updated {dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString() : 'just now'}).
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600">
                <BarChart3 className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Revenue</div>
                <div className="text-2xl font-bold">{data?.metrics.revenue}</div>
              </div>
            </div>
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-600">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Active Users</div>
                <div className="text-2xl font-bold">{data?.metrics.activeUsers}</div>
              </div>
            </div>
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600">
                <Percent className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Conversion</div>
                <div className="text-2xl font-bold">{data?.metrics.conversionRate}</div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 font-semibold text-sm">
              Recent Transactions
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data?.recentTransactions.map((txn) => (
                <div key={txn.id} className="px-5 py-3.5 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-semibold">{txn.customer}</div>
                    <div className="text-xs text-slate-400">
                      {txn.id} · {txn.date}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono font-semibold">{txn.amount}</span>
                    <span className="inline-flex items-center gap-1 text-xs capitalize">
                      {txn.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                      {txn.status === 'pending' && <Clock className="w-4 h-4 text-amber-500" />}
                      {txn.status === 'failed' && <XCircle className="w-4 h-4 text-rose-500" />}
                      {txn.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
