'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRtkQueryPreference } from '@/lib/clientPrefs';
import { useAppDispatch, useAppSelector } from '@/lib/redux/store';
import {
  fetchUsers,
  addUser,
  deleteUser,
  updateUserThunk,
  setRoleFilter,
  setSearchFilter,
  selectFilteredUsers,
  selectRoleDistribution,
} from '@/lib/redux/userSlice';
import {
  useGetUsersQuery,
  useAddUserMutation,
  useDeleteUserMutation,
  useUpdateUserMutation,
} from '@/lib/redux/apiSlice';
import UserTable from '@/components/UserTable';
import AddUserModal from '@/components/AddUserModal';
import RtkAdvancedLab from '@/components/redux/RtkAdvancedLab';
import ReduxClientLab from '@/components/redux/ReduxClientLab';
import { NewUser } from '@/lib/types';
import {
  AlertTriangle,
  ArrowRight,
  Database,
  Layers,
  Plus,
  RefreshCw,
  Server,
  Sparkles,
  XCircle,
} from 'lucide-react';

export default function ReduxPocPage() {
  const [activeTab, setActiveTab] = useState<'crud' | 'advanced' | 'client'>('crud');
  const [useRtkQuery, setUseRtkQuery] = useRtkQueryPreference();
  const [simulateFail, setSimulateFail] = useState(false);
  const [pollingInterval, setPollingInterval] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const thunkPromiseRef = useRef<{ abort: () => void } | null>(null);

  const handleToggleEngine = () => {
    setUseRtkQuery(!useRtkQuery);
  };

  // --- Redux Core (Thunks + EntityAdapter + Reselect) ---
  const dispatch = useAppDispatch();
  const thunkUsers = useAppSelector(selectFilteredUsers);
  const thunkRoleStats = useAppSelector(selectRoleDistribution);
  const { isLoading: thunkLoading, error: thunkError, roleFilter, searchFilter } =
    useAppSelector((s) => s.users);

  // --- RTK Query (selectFromResult + Polling + Optimistic Updates) ---
  const {
    data: rtkUsers,
    isLoading: rtkLoading,
    isFetching: rtkFetching,
    error: rtkErrorObj,
  } = useGetUsersQuery(
    roleFilter !== 'All' || searchFilter ? { role: roleFilter, search: searchFilter } : undefined,
    {
      skip: !useRtkQuery,
      pollingInterval,
    }
  );

  // Separate subscriber using selectFromResult (only re-renders when role counts change!)
  const { roleCounts: rtkRoleStats } = useGetUsersQuery(undefined, {
    skip: !useRtkQuery,
    selectFromResult: ({ data }) => ({
      roleCounts: (data ?? []).reduce<Record<string, number>>((acc, u) => {
        acc[u.role] = (acc[u.role] ?? 0) + 1;
        return acc;
      }, {}),
    }),
  });

  useEffect(() => {
    if (!useRtkQuery) {
      const p = dispatch(fetchUsers({ force: true }));
      thunkPromiseRef.current = p;
    }
  }, [dispatch, useRtkQuery]);

  const [addRtkUser] = useAddUserMutation();
  const [updateRtkUser] = useUpdateUserMutation();
  const [deleteRtkUser] = useDeleteUserMutation();

  const users = useRtkQuery ? rtkUsers : thunkUsers;
  const roleStats = useRtkQuery ? rtkRoleStats : thunkRoleStats;
  const isLoading = useRtkQuery ? rtkLoading : thunkLoading;
  const error = useRtkQuery
    ? rtkErrorObj
      ? 'RTK Query request failed'
      : null
    : thunkError;

  const handleAddUser = async (newUser: NewUser) => {
    if (useRtkQuery) {
      await addRtkUser({ ...newUser, simulateFail }).unwrap();
    } else {
      await dispatch(addUser({ ...newUser, simulateFail })).unwrap();
    }
  };

  const handleUpdateRole = async (id: string, role: string) => {
    if (useRtkQuery) {
      await updateRtkUser({ id, role, simulateFail }).unwrap();
    } else {
      await dispatch(updateUserThunk({ id, role, simulateFail })).unwrap();
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (useRtkQuery) {
      await deleteRtkUser({ id, simulateFail }).unwrap();
    } else {
      await dispatch(deleteUser({ id, simulateFail })).unwrap();
    }
  };

  const abortThunk = () => {
    thunkPromiseRef.current?.abort();
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-purple-200 dark:border-purple-900/70 bg-gradient-to-r from-purple-50 via-white to-indigo-50 dark:from-purple-950/30 dark:via-slate-900 dark:to-indigo-950/30 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-purple-700 dark:text-purple-300 text-xs font-bold uppercase tracking-wider mb-1">
            <Database className="w-4 h-4" /> Redux Toolkit 2.12 + RTK Query Suite
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Redux Core &amp; RTK Query Observatory
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Full showcase: <code>createEntityAdapter</code>, <code>createSelector</code>, <code>createListenerMiddleware</code>, Undo/Redo, granular cache tags, optimistic rollbacks, <code>builder.infiniteQuery</code>, <code>skipToken</code>, and <code>onCacheEntryAdded</code> streaming.
          </p>
        </div>

        <Link
          href="/redux-poc/alt"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0 shadow-sm"
        >
          Test Cross-Route Cache <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Sub-Lab Tabs */}
      <div role="tablist" aria-label="Redux laboratory sections" className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'crud'}
          onClick={() => setActiveTab('crud')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors ${
            activeTab === 'crud'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          <Server className="w-4 h-4" /> CRUD, Rollback &amp; Selectors
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'advanced'}
          onClick={() => setActiveTab('advanced')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors ${
            activeTab === 'advanced'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          <Layers className="w-4 h-4" /> Infinite, Pagination, skipToken &amp; Retry
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'client'}
          onClick={() => setActiveTab('client')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors ${
            activeTab === 'client'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          <Sparkles className="w-4 h-4" /> Client Undo/Redo, Listeners &amp; Stream
        </button>
      </div>

      {activeTab === 'crud' && (
        <div className="space-y-5">
          {/* Controls Strip */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {useRtkQuery ? 'RTK Query Mode' : 'Redux Thunk + EntityAdapter'}
                </div>
                <div className="text-[11px] text-slate-500">
                  {useRtkQuery ? 'Tag cache + optimistic undo' : 'Manual thunks + Reselect'}
                </div>
              </div>
              <input
                type="checkbox"
                aria-label="Toggle RTK Query mode"
                checked={useRtkQuery}
                onChange={handleToggleEngine}
                className="h-5 w-5 accent-purple-600 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/50">
              <div>
                <div className="text-xs font-bold text-rose-800 dark:text-rose-200 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Simulate Server 500
                </div>
                <div className="text-[11px] text-rose-600 dark:text-rose-300">
                  Test optimistic rollback!
                </div>
              </div>
              <input
                type="checkbox"
                aria-label="Simulate server 500 failure"
                checked={simulateFail}
                onChange={(e) => setSimulateFail(e.target.checked)}
                className="h-5 w-5 accent-rose-600 cursor-pointer"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="rtk-polling" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                RTK Polling Interval
              </label>
              <select
                id="rtk-polling"
                disabled={!useRtkQuery}
                value={pollingInterval}
                onChange={(e) => setPollingInterval(Number(e.target.value))}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs disabled:opacity-40"
              >
                <option value={0}>Disabled</option>
                <option value={3000}>Every 3s</option>
                <option value={6000}>Every 6s</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2">
              {!useRtkQuery && thunkLoading && (
                <button
                  type="button"
                  onClick={abortThunk}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 text-xs font-semibold"
                >
                  <XCircle className="w-3.5 h-3.5" /> Abort Thunk
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold shadow-sm"
              >
                <Plus className="w-4 h-4" /> Add User
              </button>
            </div>
          </div>

          {/* Derived Selector / selectFromResult Stats + Filters */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 mr-1">
                {useRtkQuery ? 'selectFromResult:' : 'createSelector:'}
              </span>
              {(['All', 'Admin', 'Editor', 'Viewer', 'User'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => dispatch(setRoleFilter(r))}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    roleFilter === r
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {r} {r !== 'All' ? `(${roleStats[r] ?? 0})` : `(${users?.length ?? 0})`}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {useRtkQuery && rtkFetching && !rtkLoading && (
                <span className="inline-flex items-center gap-1 text-xs text-purple-600 dark:text-purple-300 font-medium">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Syncing…
                </span>
              )}
              <input
                type="search"
                aria-label="Filter users"
                value={searchFilter}
                onChange={(e) => dispatch(setSearchFilter(e.target.value))}
                placeholder="Filter by name or email…"
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm w-56"
              />
            </div>
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-200 text-sm">
              {error}
            </div>
          )}

          <UserTable
            users={users}
            isLoading={isLoading}
            onUpdateRole={handleUpdateRole}
            onDelete={handleDeleteUser}
            caption="Redux users directory"
          />

          <AddUserModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onSubmit={handleAddUser}
          />
        </div>
      )}

      {activeTab === 'advanced' && <RtkAdvancedLab />}
      {activeTab === 'client' && <ReduxClientLab />}
    </div>
  );
}
