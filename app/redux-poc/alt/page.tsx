'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useAppDispatch, useAppSelector } from '@/lib/redux/store';
import { fetchUsers, userEntitySelectors } from '@/lib/redux/userSlice';
import { useGetUsersQuery } from '@/lib/redux/apiSlice';
import { useRtkQueryPreference } from '@/lib/clientPrefs';
import UserTable from '@/components/UserTable';
import { ArrowLeft, RefreshCw } from 'lucide-react';

export default function ReduxAltPage() {
  const [useRtkQuery] = useRtkQueryPreference();

  const dispatch = useAppDispatch();
  const thunkUsers = useAppSelector(userEntitySelectors.selectAll);
  const thunkLoading = useAppSelector((s) => s.users.isLoading);

  useEffect(() => {
    if (!useRtkQuery) {
      dispatch(fetchUsers({ force: true }));
    }
  }, [dispatch, useRtkQuery]);

  const { data: rtkUsers, isLoading: rtkLoading, isFetching: rtkFetching } = useGetUsersQuery(
    undefined,
    { skip: !useRtkQuery }
  );

  const users = useRtkQuery ? rtkUsers : thunkUsers;
  const isLoading = useRtkQuery ? rtkLoading : thunkLoading;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Link
              href="/redux-poc"
              aria-label="Back to Redux Suite"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-purple-600"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Redux Cross-Route Cache Test
              {useRtkQuery && rtkFetching && !rtkLoading && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-xs font-medium">
                  <RefreshCw className="w-3 h-3 animate-spin" /> Revalidating
                </span>
              )}
            </h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Active Engine: <strong>{useRtkQuery ? 'RTK Query (Instant cache hit!)' : 'Redux Thunk (Dispatches fetch on mount)'}</strong>.
          </p>
        </div>
      </div>

      <UserTable users={users} isLoading={isLoading} caption="Redux cross-route users table" />
    </div>
  );
}
