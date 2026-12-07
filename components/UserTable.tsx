'use client';

import { useId } from 'react';
import { User } from '@/lib/types';
import { Eye, Trash2, UserCircle2 } from 'lucide-react';

interface Props {
  users?: User[];
  isLoading: boolean;
  caption?: string;
  onDelete?: (id: string) => void;
  onUpdateRole?: (id: string, role: string) => void;
  onInspectUser?: (user: User) => void;
}

const ROLE_BADGES: Record<string, string> = {
  Admin: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200',
  Editor: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200',
  Viewer: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  User: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
};

export default function UserTable({
  users,
  isLoading,
  caption = 'Workspace users directory',
  onDelete,
  onUpdateRole,
  onInspectUser,
}: Props) {
  const captionId = useId();

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center justify-center p-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
      >
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mb-3" />
        <span className="text-sm text-slate-500 dark:text-slate-400">Loading directory…</span>
      </div>
    );
  }

  if (!users || users.length === 0) {
    return (
      <div className="text-center p-12 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900">
        <UserCircle2 className="mx-auto h-12 w-12 text-slate-400 mb-3" aria-hidden="true" />
        <p className="font-medium">No users match the current query.</p>
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={captionId}
      className="table-scroll-region responsive-user-table rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm"
    >
      <table className="w-full text-sm text-left border-separate border-spacing-0">
        <caption id={captionId} className="visually-hidden">
          {caption}
        </caption>
        <thead className="sticky top-0 z-10 text-xs text-slate-600 dark:text-slate-300 uppercase bg-slate-50 dark:bg-slate-800/95">
          <tr>
            <th scope="col" className="px-5 py-3.5 font-semibold border-b border-slate-200 dark:border-slate-700">
              User
            </th>
            <th scope="col" className="px-5 py-3.5 font-semibold border-b border-slate-200 dark:border-slate-700">
              Email
            </th>
            <th scope="col" className="px-5 py-3.5 font-semibold border-b border-slate-200 dark:border-slate-700">
              Role
            </th>
            <th scope="col" className="px-5 py-3.5 font-semibold border-b border-slate-200 dark:border-slate-700">
              Department
            </th>
            <th scope="col" className="px-5 py-3.5 font-semibold border-b border-slate-200 dark:border-slate-700">
              Joined
            </th>
            {(onDelete || onInspectUser) && (
              <th
                scope="col"
                className="px-5 py-3.5 font-semibold text-right border-b border-slate-200 dark:border-slate-700"
              >
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {users.map((user) => {
            const isOptimistic = user.id.startsWith('optimistic-');
            return (
              <tr
                key={user.id}
                className={`transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${
                  isOptimistic ? 'opacity-75 bg-emerald-50/40 dark:bg-emerald-950/20' : ''
                }`}
              >
                <th scope="row" className="px-5 py-3.5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-bold shrink-0">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span>{user.name}</span>
                        {isOptimistic && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-mono">
                            optimistic
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">{user.id}</div>
                    </div>
                  </div>
                </th>
                <td data-label="Email" className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                  {user.email}
                </td>
                <td data-label="Role" className="px-5 py-3.5">
                  {onUpdateRole && !isOptimistic ? (
                    <select
                      aria-label={`Change role for ${user.name}`}
                      value={user.role}
                      onChange={(e) => onUpdateRole(user.id, e.target.value)}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                    >
                      <option value="Admin">Admin</option>
                      <option value="Editor">Editor</option>
                      <option value="Viewer">Viewer</option>
                      <option value="User">User</option>
                    </select>
                  ) : (
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        ROLE_BADGES[user.role] ?? ROLE_BADGES.User
                      }`}
                    >
                      {user.role}
                    </span>
                  )}
                </td>
                <td data-label="Department" className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                  {user.department ?? 'Engineering'}
                </td>
                <td data-label="Joined" className="px-5 py-3.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {new Date(user.createdAt).toLocaleDateString()}
                </td>
                {(onDelete || onInspectUser) && (
                  <td data-label="Actions" className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      {onInspectUser && !isOptimistic && (
                        <button
                          type="button"
                          onClick={() => onInspectUser(user)}
                          aria-label={`Inspect details for ${user.name}`}
                          className="p-2 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-lg transition-colors"
                        >
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                      {onDelete && !isOptimistic && (
                        <button
                          type="button"
                          onClick={() => onDelete(user.id)}
                          aria-label={`Delete ${user.name}`}
                          className="p-2 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
