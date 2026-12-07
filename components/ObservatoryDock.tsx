'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  useQueryClient,
  useIsFetching,
  useIsMutating,
  onlineManager,
  focusManager,
} from '@tanstack/react-query';
import { telemetryBus } from '@/lib/telemetry';
import { useAppDispatch, useAppSelector } from '@/lib/redux/store';
import { undoClientState, redoClientState } from '@/lib/redux/clientLabSlice';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Database,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Trash2,
  Wifi,
  WifiOff,
  Zap,
  Eye,
  XCircle,
} from 'lucide-react';

interface QuerySnapshotRow {
  queryHash: string;
  queryKey: string;
  status: string;
  fetchStatus: string;
  isStale: boolean;
  observers: number;
  dataUpdatedAt: number;
}

export default function ObservatoryDock({
  isOpen,
  onToggle,
}: {
  isOpen: boolean;
  onToggle: () => void;
}) {
  const [activeTab, setActiveTab] = useState<'network' | 'tanstack' | 'redux'>('network');
  const [isOnline, setIsOnline] = useState(true);
  const [queryRows, setQueryRows] = useState<QuerySnapshotRow[]>([]);

  const queryClient = useQueryClient();
  const isFetching = useIsFetching();
  const isMutating = useIsMutating();

  const dispatch = useAppDispatch();
  const { past, future } = useAppSelector((s) => s.clientLab);

  const { networkLogs, reduxActions } = useSyncExternalStore(
    telemetryBus.subscribe,
    telemetryBus.getSnapshot,
    telemetryBus.getSnapshot
  );

  // Sync live TanStack Query Cache Explorer (deferred past render via timer to avoid setState-in-render)
  useEffect(() => {
    let active = true;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const flushSync = () => {
      timerId = null;
      if (!active) return;
      const queries = queryClient.getQueryCache().getAll();
      setQueryRows(
        queries.map((q) => ({
          queryHash: q.queryHash,
          queryKey: JSON.stringify(q.queryKey),
          status: q.state.status,
          fetchStatus: q.state.fetchStatus,
          isStale: q.isStale(),
          observers: q.getObserversCount(),
          dataUpdatedAt: q.state.dataUpdatedAt,
        }))
      );
    };

    const scheduleSync = () => {
      if (timerId !== null) return;
      timerId = setTimeout(flushSync, 0);
    };

    scheduleSync();
    const unsubQuery = queryClient.getQueryCache().subscribe(scheduleSync);
    const unsubMutation = queryClient.getMutationCache().subscribe(scheduleSync);
    return () => {
      active = false;
      if (timerId !== null) clearTimeout(timerId);
      unsubQuery();
      unsubMutation();
    };
  }, [queryClient]);

  const toggleOnlineSimulation = () => {
    const next = !isOnline;
    setIsOnline(next);
    onlineManager.setOnline(next);
    window.dispatchEvent(new Event(next ? 'online' : 'offline'));
    telemetryBus.pushToast({
      title: next ? 'Network Restored (Online)' : 'Simulated Offline Mode',
      description: next
        ? 'Paused TanStack queries & mutations are resuming.'
        : 'Queries pause (fetchStatus: paused) and mutations queue.',
      variant: next ? 'success' : 'warning',
      engine: 'TanStack Query',
    });
  };

  const simulateWindowFocus = () => {
    focusManager.setFocused(true);
    window.dispatchEvent(new Event('focus'));
    telemetryBus.pushToast({
      title: 'Simulated Window Focus',
      description: 'Triggered focus revalidation on stale TanStack & RTK Query caches.',
      variant: 'info',
    });
  };

  return (
    <aside
      aria-label="State and Network Observatory"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md shadow-2xl"
    >
      {/* Compact Top Bar */}
      <div className="max-w-7xl mx-auto px-4 h-12 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 overflow-x-auto">
          <button
            type="button"
            onClick={onToggle}
            className="flex items-center gap-2 font-semibold text-sm text-slate-800 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shrink-0"
          >
            <Activity className="w-4 h-4 text-indigo-500" />
            <span>State & Network Observatory</span>
            {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>

          <div className="hidden sm:flex items-center gap-2 text-xs">
            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono">
              HTTP: {networkLogs.length}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-mono">
              TQ Queries: {queryRows.length}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-mono">
              Redux Actions: {reduxActions.length}
            </span>
            {(isFetching > 0 || isMutating > 0) && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 font-medium">
                <RefreshCw className="w-3 h-3 animate-spin" />
                {isFetching} fetching / {isMutating} mutating
              </span>
            )}
          </div>
        </div>

        {/* Global Environment Simulators */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={simulateWindowFocus}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
            title="Trigger focus revalidation without switching browser tabs"
          >
            <Eye className="w-3.5 h-3.5 text-sky-500" />
            Simulate Focus
          </button>
          <button
            type="button"
            onClick={toggleOnlineSimulation}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              isOnline
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                : 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-200'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'Online' : 'Offline Mode'}</span>
          </button>
        </div>
      </div>

      {/* Expanded Drawer Body */}
      {isOpen && (
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/95">
          <div className="max-w-7xl mx-auto px-4 py-3">
            {/* Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div role="tablist" aria-label="Observatory panels" className="flex items-center gap-1 bg-slate-200/70 dark:bg-slate-800 p-1 rounded-lg">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'network'}
                  onClick={() => setActiveTab('network')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    activeTab === 'network'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5 text-sky-500" />
                  Network Waterfall ({networkLogs.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'tanstack'}
                  onClick={() => setActiveTab('tanstack')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    activeTab === 'tanstack'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5 text-emerald-500" />
                  TanStack Cache ({queryRows.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'redux'}
                  onClick={() => setActiveTab('redux')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    activeTab === 'redux'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Database className="w-3.5 h-3.5 text-purple-500" />
                  Redux Actions & Undo ({reduxActions.length})
                </button>
              </div>

              {activeTab === 'network' && (
                <button
                  type="button"
                  onClick={() => telemetryBus.clearNetworkLogs()}
                  className="text-xs text-slate-500 hover:text-rose-600 flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear Waterfall
                </button>
              )}
              {activeTab === 'redux' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={past.length === 0}
                    onClick={() => dispatch(undoClientState())}
                    className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40 flex items-center gap-1 bg-white dark:bg-slate-800"
                  >
                    <RotateCcw className="w-3 h-3" /> Undo ({past.length})
                  </button>
                  <button
                    type="button"
                    disabled={future.length === 0}
                    onClick={() => dispatch(redoClientState())}
                    className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40 flex items-center gap-1 bg-white dark:bg-slate-800"
                  >
                    <RotateCw className="w-3 h-3" /> Redo ({future.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => telemetryBus.clearReduxActions()}
                    className="text-xs text-slate-500 hover:text-rose-600 flex items-center gap-1 ml-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear Log
                  </button>
                </div>
              )}
            </div>

            {/* Panel Body */}
            <div className="h-56 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2 font-mono text-xs">
              {activeTab === 'network' && (
                networkLogs.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-slate-400">
                    No HTTP calls recorded yet. Trigger a query or mutation to inspect deduplication & latency.
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="text-slate-500 border-b border-slate-100 dark:border-slate-800">
                        <th className="py-1.5 px-2">Time</th>
                        <th className="py-1.5 px-2">Engine</th>
                        <th className="py-1.5 px-2">Method</th>
                        <th className="py-1.5 px-2">Endpoint</th>
                        <th className="py-1.5 px-2">Status</th>
                        <th className="py-1.5 px-2 text-right">Duration</th>
                      </tr>
                    </thead>
                    <tbody>
                      {networkLogs.map((log) => (
                        <tr key={log.id} className="border-b border-slate-50 dark:border-slate-900 hover:bg-slate-50 dark:hover:bg-slate-900/60">
                          <td className="py-1.5 px-2 text-slate-400 whitespace-nowrap">{log.startedAt}</td>
                          <td className="py-1.5 px-2 whitespace-nowrap">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                log.engine === 'TanStack Query'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  : log.engine === 'RTK Query'
                                    ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                                    : log.engine === 'Redux Thunk'
                                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              }`}
                            >
                              {log.engine}
                            </span>
                          </td>
                          <td className="py-1.5 px-2 font-bold text-slate-700 dark:text-slate-200">{log.method}</td>
                          <td className="py-1.5 px-2 text-slate-600 dark:text-slate-300 truncate max-w-xs" title={log.url}>
                            {log.url} {log.note ? <span className="text-slate-400">({log.note})</span> : null}
                          </td>
                          <td className="py-1.5 px-2 whitespace-nowrap">
                            <span
                              className={
                                log.status === 'PENDING'
                                  ? 'text-amber-500'
                                  : log.status === 'ABORTED'
                                    ? 'text-orange-500'
                                    : typeof log.status === 'number' && log.status < 400
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-rose-600 dark:text-rose-400'
                              }
                            >
                              {log.status}
                            </span>
                          </td>
                          <td className="py-1.5 px-2 text-right text-slate-500 whitespace-nowrap">
                            {log.status === 'PENDING' ? '…' : `${log.durationMs}ms`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}

              {activeTab === 'tanstack' && (
                queryRows.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-slate-400">
                    TanStack QueryCache is currently empty.
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="text-slate-500 border-b border-slate-100 dark:border-slate-800">
                        <th className="py-1.5 px-2">Query Key</th>
                        <th className="py-1.5 px-2">State</th>
                        <th className="py-1.5 px-2">FetchStatus</th>
                        <th className="py-1.5 px-2">Observers</th>
                        <th className="py-1.5 px-2 text-right">Cache Controls</th>
                      </tr>
                    </thead>
                    <tbody>
                      {queryRows.map((row) => {
                        const parsedKey = JSON.parse(row.queryKey);
                        const stateLabel =
                          row.observers === 0
                            ? 'inactive'
                            : row.fetchStatus === 'fetching'
                              ? 'fetching'
                              : row.isStale
                                ? 'stale'
                                : 'fresh';
                        return (
                          <tr key={row.queryHash} className="border-b border-slate-50 dark:border-slate-900">
                            <td className="py-1.5 px-2 text-slate-800 dark:text-slate-200 max-w-xs truncate" title={row.queryKey}>
                              {row.queryKey}
                            </td>
                            <td className="py-1.5 px-2">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                  stateLabel === 'fresh'
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                    : stateLabel === 'fetching'
                                      ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                                      : stateLabel === 'stale'
                                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                }`}
                              >
                                {stateLabel} ({row.status})
                              </span>
                            </td>
                            <td className="py-1.5 px-2 text-slate-500">{row.fetchStatus}</td>
                            <td className="py-1.5 px-2 text-slate-600 dark:text-slate-300">{row.observers}</td>
                            <td className="py-1.5 px-2 text-right space-x-1 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => queryClient.invalidateQueries({ queryKey: parsedKey })}
                                className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 hover:underline"
                              >
                                Invalidate
                              </button>
                              <button
                                type="button"
                                onClick={() => queryClient.refetchQueries({ queryKey: parsedKey })}
                                className="px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 hover:underline"
                              >
                                Refetch
                              </button>
                              <button
                                type="button"
                                onClick={() => queryClient.cancelQueries({ queryKey: parsedKey })}
                                className="px-1.5 py-0.5 rounded bg-orange-50 dark:bg-orange-950 text-orange-700 dark:text-orange-300 hover:underline inline-flex items-center gap-0.5"
                              >
                                <XCircle className="w-3 h-3" /> Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => queryClient.removeQueries({ queryKey: parsedKey })}
                                className="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 hover:underline"
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )
              )}

              {activeTab === 'redux' && (
                reduxActions.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-slate-400">
                    No Redux actions dispatched yet.
                  </div>
                ) : (
                  <div className="space-y-1">
                    {reduxActions.map((act) => (
                      <div
                        key={act.id}
                        className="flex items-center justify-between gap-3 px-2 py-1 rounded hover:bg-slate-50 dark:hover:bg-slate-900 border-b border-slate-50 dark:border-slate-900"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-slate-400 shrink-0">{act.timestamp}</span>
                          <span className="font-semibold text-purple-700 dark:text-purple-300 shrink-0">
                            {act.type}
                          </span>
                          <span className="text-slate-500 truncate">{act.payloadPreview}</span>
                        </div>
                        <span className="text-slate-400 shrink-0">{act.durationMs}ms</span>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
