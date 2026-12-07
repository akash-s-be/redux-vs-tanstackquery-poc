'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  useQuery,
  useMutation,
  useQueryClient,
  useIsFetching,
  useMutationState,
} from '@tanstack/react-query';
import { usersQueryOptions } from '@/lib/query/queryOptions';
import { trackedFetch, telemetryBus } from '@/lib/telemetry';
import UserTable from '@/components/UserTable';
import AddUserModal from '@/components/AddUserModal';
import UserDetailDialog from '@/components/UserDetailDialog';
import {
  DedupSelectParallelLab,
  SuspenseOfflineLab,
} from '@/components/query/TanStackAdvancedLabs';
import { NewUser, UpdateUserPayload, User } from '@/lib/types';
import {
  AlertTriangle,
  ArrowRight,
  Layers,
  ListEnd,
  Network,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldAlert,
  Zap,
} from 'lucide-react';

export default function QueryPocPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'playground' | 'dedup' | 'suspense'>('playground');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inspectingUser, setInspectingUser] = useState<User | null>(null);

  // Playground Configuration
  const [refetchOnWindowFocus, setRefetchOnWindowFocus] = useState(true);
  const [refetchOnReconnect, setRefetchOnReconnect] = useState(true);
  const [pollingInterval, setPollingInterval] = useState<number>(0);
  const [staleTime, setStaleTime] = useState<number>(10000);
  const [gcTime, setGcTime] = useState<number>(5 * 60 * 1000);
  const [simulateFail, setSimulateFail] = useState(false);

  const globalFetching = useIsFetching();
  const activeMutations = useMutationState({
    filters: { status: 'pending' },
    select: (m) => m.options.mutationKey?.[0] ?? 'mutation',
  });

  const baseOptions = usersQueryOptions();
  const {
    data: users,
    isLoading,
    error,
    isFetching,
    status,
    fetchStatus,
    isStale,
    dataUpdatedAt,
  } = useQuery({
    ...baseOptions,
    refetchOnWindowFocus,
    refetchOnReconnect,
    refetchInterval: pollingInterval || false,
    staleTime,
    gcTime,
  });

  // Optimistic Add
  const addUserMutation = useMutation({
    mutationKey: ['add-user'],
    mutationFn: async (newUser: NewUser) => {
      const response = await trackedFetch(
        `/api/users${simulateFail ? '?fail=true' : ''}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newUser),
        },
        'TanStack Query',
        simulateFail ? 'POST (Simulated 500)' : 'optimistic addUser'
      );
      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || 'Failed to add user');
      }
      return response.json() as Promise<User>;
    },
    onMutate: async (newUser) => {
      await queryClient.cancelQueries({ queryKey: baseOptions.queryKey });
      const previousUsers = queryClient.getQueryData<User[]>(baseOptions.queryKey);

      if (previousUsers) {
        queryClient.setQueryData<User[]>(baseOptions.queryKey, [
          {
            id: `optimistic-${Date.now()}`,
            ...newUser,
            createdAt: new Date().toISOString(),
          },
          ...previousUsers,
        ]);
      }
      return { previousUsers };
    },
    onError: (err, _newUser, context) => {
      if (context?.previousUsers) {
        queryClient.setQueryData(baseOptions.queryKey, context.previousUsers);
      }
      telemetryBus.pushToast({
        title: 'TanStack Rollback Executed',
        description: err.message,
        variant: 'error',
        engine: 'TanStack Query',
      });
    },
    onSuccess: (created) => {
      telemetryBus.pushToast({
        title: 'User Synced',
        description: `Added "${created.name}" and invalidated query cache.`,
        variant: 'success',
        engine: 'TanStack Query',
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  // Optimistic Role Update
  const updateRoleMutation = useMutation({
    mutationKey: ['update-role'],
    mutationFn: async (payload: UpdateUserPayload) => {
      const response = await trackedFetch(
        `/api/users${simulateFail ? '?fail=true' : ''}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
        'TanStack Query',
        'optimistic PATCH role'
      );
      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || 'Failed to update role');
      }
      return response.json() as Promise<User>;
    },
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: baseOptions.queryKey });
      const previousUsers = queryClient.getQueryData<User[]>(baseOptions.queryKey);
      if (previousUsers) {
        queryClient.setQueryData<User[]>(
          baseOptions.queryKey,
          previousUsers.map((u) => (u.id === patch.id ? { ...u, ...patch } : u))
        );
      }
      return { previousUsers };
    },
    onError: (err, _patch, context) => {
      if (context?.previousUsers) {
        queryClient.setQueryData(baseOptions.queryKey, context.previousUsers);
      }
      telemetryBus.pushToast({
        title: 'Role Update Rolled Back',
        description: err.message,
        variant: 'error',
        engine: 'TanStack Query',
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  // Optimistic Delete
  const deleteUserMutation = useMutation({
    mutationKey: ['delete-user'],
    mutationFn: async (id: string) => {
      const response = await trackedFetch(
        `/api/users?id=${encodeURIComponent(id)}${simulateFail ? '&fail=true' : ''}`,
        { method: 'DELETE' },
        'TanStack Query',
        'optimistic DELETE'
      );
      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || 'Failed to delete user');
      }
      return id;
    },
    onMutate: async (deletedId) => {
      await queryClient.cancelQueries({ queryKey: baseOptions.queryKey });
      const previousUsers = queryClient.getQueryData<User[]>(baseOptions.queryKey);
      if (previousUsers) {
        queryClient.setQueryData<User[]>(
          baseOptions.queryKey,
          previousUsers.filter((u) => u.id !== deletedId)
        );
      }
      return { previousUsers };
    },
    onError: (err, _id, context) => {
      if (context?.previousUsers) {
        queryClient.setQueryData(baseOptions.queryKey, context.previousUsers);
      }
      telemetryBus.pushToast({
        title: 'Delete Rolled Back',
        description: err.message,
        variant: 'error',
        engine: 'TanStack Query',
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/70 bg-gradient-to-r from-emerald-50 via-white to-sky-50 dark:from-emerald-950/30 dark:via-slate-900 dark:to-sky-950/20 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-xs font-bold uppercase tracking-wider mb-1">
            <Zap className="w-4 h-4" /> TanStack Query v5 Full Suite
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            TanStack Query v5 Observatory
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Type-safe <code>queryOptions</code>, SWR lifecycle (<code>staleTime</code> vs <code>gcTime</code>), optimistic rollback, seeded <code>initialData</code>, <code>select</code>, parallel <code>useQueries</code>, <code>AbortSignal</code>, Suspense, and offline mutation queueing.
          </p>
        </div>

        <Link
          href="/query-poc/alt"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0 shadow-sm"
        >
          Test Cross-Route Cache <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Dedicated Feature Sub-Routes Hub */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Link
          href="/query-poc/pagination"
          className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-400 transition-colors"
        >
          <Layers className="w-4 h-4 text-emerald-500 mb-1.5" />
          <div className="font-semibold text-sm">Pagination + Prefetch</div>
          <div className="text-[11px] text-slate-500">keepPreviousData</div>
        </Link>
        <Link
          href="/query-poc/infinite"
          className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-400 transition-colors"
        >
          <ListEnd className="w-4 h-4 text-emerald-500 mb-1.5" />
          <div className="font-semibold text-sm">Infinite Scroll</div>
          <div className="text-[11px] text-slate-500">maxPages + Observer</div>
        </Link>
        <Link
          href="/query-poc/dependent"
          className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-400 transition-colors"
        >
          <Network className="w-4 h-4 text-emerald-500 mb-1.5" />
          <div className="font-semibold text-sm">Dependent Queries</div>
          <div className="text-[11px] text-slate-500">enabled + parallel</div>
        </Link>
        <Link
          href="/query-poc/retry"
          className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-400 transition-colors"
        >
          <RotateCcw className="w-4 h-4 text-emerald-500 mb-1.5" />
          <div className="font-semibold text-sm">Retry &amp; Backoff</div>
          <div className="text-[11px] text-slate-500">Exponential recovery</div>
        </Link>
        <Link
          href="/query-poc/prefetching"
          className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-400 transition-colors"
        >
          <Zap className="w-4 h-4 text-emerald-500 mb-1.5" />
          <div className="font-semibold text-sm">Hover Prefetching</div>
          <div className="text-[11px] text-slate-500">ensureQueryData</div>
        </Link>
      </div>

      {/* Main Lab Tabs */}
      <div role="tablist" aria-label="TanStack Query labs" className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'playground'}
          onClick={() => setActiveTab('playground')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors ${
            activeTab === 'playground'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          <Settings2 className="w-4 h-4" /> SWR Playground, Optimistic &amp; Seeded Cache
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'dedup'}
          onClick={() => setActiveTab('dedup')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors ${
            activeTab === 'dedup'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          <Zap className="w-4 h-4" /> select, Parallel useQueries &amp; Cancellation
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'suspense'}
          onClick={() => setActiveTab('suspense')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors ${
            activeTab === 'suspense'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          <ShieldAlert className="w-4 h-4" /> Suspense, ErrorBoundary &amp; Offline Queue
        </button>
      </div>

      {activeTab === 'playground' && (
        <div className="space-y-5">
          {/* Controls Panel */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                  status: <strong>{status}</strong>
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                  fetchStatus: <strong>{fetchStatus}</strong>
                </span>
                <span
                  className={`px-2 py-0.5 rounded ${
                    isStale
                      ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                      : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  {isStale ? 'STALE' : 'FRESH'}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                  updated: {dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString() : '—'}
                </span>
                <span className="px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300">
                  useIsFetching: {globalFetching}
                </span>
                {activeMutations.length > 0 && (
                  <span className="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-200">
                    mutating: {activeMutations.join(', ')}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {isFetching && (
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Syncing…
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Add User
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs font-medium cursor-pointer">
                <span>Refetch on Focus</span>
                <input
                  type="checkbox"
                  checked={refetchOnWindowFocus}
                  onChange={() => setRefetchOnWindowFocus((v) => !v)}
                  className="accent-emerald-600 h-4 w-4"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs font-medium cursor-pointer">
                <span>Refetch on Reconnect</span>
                <input
                  type="checkbox"
                  checked={refetchOnReconnect}
                  onChange={() => setRefetchOnReconnect((v) => !v)}
                  className="accent-emerald-600 h-4 w-4"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/60 dark:border-rose-900/50 text-xs font-semibold text-rose-800 dark:text-rose-200 cursor-pointer">
                <span className="flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Simulate 500
                </span>
                <input
                  type="checkbox"
                  checked={simulateFail}
                  onChange={(e) => setSimulateFail(e.target.checked)}
                  className="accent-rose-600 h-4 w-4"
                />
              </label>

              <div>
                <label htmlFor="tq-stale" className="block text-[11px] font-semibold text-slate-500 mb-1">
                  staleTime
                </label>
                <select
                  id="tq-stale"
                  value={staleTime}
                  onChange={(e) => setStaleTime(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                >
                  <option value={0}>0ms (Immediately stale)</option>
                  <option value={10000}>10s</option>
                  <option value={60000}>60s</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="tq-gc" className="block text-[11px] font-semibold text-slate-500 mb-1">
                    gcTime
                  </label>
                  <select
                    id="tq-gc"
                    value={gcTime}
                    onChange={(e) => setGcTime(Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value={5000}>5s</option>
                    <option value={300000}>5m</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="tq-poll" className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Polling
                  </label>
                  <select
                    id="tq-poll"
                    value={pollingInterval}
                    onChange={(e) => setPollingInterval(Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value={0}>Off</option>
                    <option value={3000}>3s</option>
                    <option value={6000}>6s</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-200 text-sm">
              {(error as Error).message}
            </div>
          )}

          <p className="text-xs text-slate-500">
            Tip: Click the <strong>Eye icon</strong> on any user row to test <strong>Seeded Detail Cache (<code>initialData</code> + <code>initialDataUpdatedAt</code>)</strong>, or toggle <strong>Simulate 500</strong> and add/update/delete a user to watch instant rollback!
          </p>

          <UserTable
            users={users}
            isLoading={isLoading}
            onInspectUser={(u) => setInspectingUser(u)}
            onUpdateRole={(id, role) => updateRoleMutation.mutate({ id, role })}
            onDelete={(id) => deleteUserMutation.mutate(id)}
            caption="TanStack Query interactive users directory"
          />

          <AddUserModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onSubmit={async (u) => {
              await addUserMutation.mutateAsync(u);
            }}
          />

          <UserDetailDialog
            user={inspectingUser}
            onClose={() => setInspectingUser(null)}
          />
        </div>
      )}

      {activeTab === 'dedup' && <DedupSelectParallelLab />}
      {activeTab === 'suspense' && <SuspenseOfflineLab />}
    </div>
  );
}
