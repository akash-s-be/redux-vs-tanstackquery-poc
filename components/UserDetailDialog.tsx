'use client';

import { useEffect, useId, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { User } from '@/lib/types';
import { userDetailQueryOptions } from '@/lib/query/queryOptions';
import { RefreshCw, Shield, X, Clock } from 'lucide-react';

interface Props {
  user: User | null;
  onClose: () => void;
}

export default function UserDetailDialog({ user, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const queryClient = useQueryClient();

  const listQueryState = queryClient.getQueryState(['users', {}]);

  // Seeded Cache Demo: renders immediately from list item via initialData while fetching full profile!
  const { data: detail, isFetching } = useQuery({
    ...userDetailQueryOptions(user?.id ?? ''),
    enabled: Boolean(user?.id),
    initialData: user
      ? {
          ...user,
          permissions: ['loading-full-permissions...'],
          projectsCount: 0,
          postsCount: 0,
          activityLog: [],
        }
      : undefined,
    initialDataUpdatedAt: listQueryState?.dataUpdatedAt,
    staleTime: 0, // Always background-enrich when opened
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (user && !dialog.open) {
      dialog.showModal();
    } else if (!user && dialog.open) {
      dialog.close();
    }
  }, [user]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
      className="m-auto p-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl w-[min(94dvw,34rem)]"
    >
      {user && detail && (
        <div>
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center">
                {detail.name.charAt(0)}
              </div>
              <div>
                <h1 id={titleId} className="font-semibold text-lg leading-tight">
                  {detail.name}
                </h1>
                <p className="text-xs text-slate-500">{detail.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isFetching && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                  <RefreshCw className="w-3 h-3 animate-spin" /> Enriching…
                </span>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close user inspector"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-5 text-sm">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 text-xs text-slate-600 dark:text-slate-300">
              <strong className="text-emerald-600 dark:text-emerald-400">
                Seeded Cache (initialData + initialDataUpdatedAt):
              </strong>{' '}
              The modal rendered immediately using the cached list row, while TanStack Query fetched full permissions & activity logs in the background.
            </div>

            <p className="text-slate-700 dark:text-slate-300">
              {detail.bio ?? `${detail.role} in ${detail.department ?? 'Engineering'}`}
            </p>

            <div>
              <div className="flex items-center gap-1.5 font-semibold text-xs uppercase tracking-wider text-slate-500 mb-2">
                <Shield className="w-3.5 h-3.5 text-indigo-500" /> Permissions
              </div>
              <div className="flex flex-wrap gap-1.5">
                {detail.permissions.map((perm) => (
                  <span
                    key={perm}
                    className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-mono text-xs"
                  >
                    {perm}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 font-semibold text-xs uppercase tracking-wider text-slate-500 mb-2">
                <Clock className="w-3.5 h-3.5 text-sky-500" /> Recent Activity
              </div>
              {detail.activityLog.length === 0 ? (
                <p className="text-xs text-slate-400 animate-pulse">Loading activity stream…</p>
              ) : (
                <ul className="space-y-2">
                  {detail.activityLog.map((evt) => (
                    <li
                      key={evt.id}
                      className="flex items-center justify-between text-xs p-2.5 rounded-lg border border-slate-100 dark:border-slate-800"
                    >
                      <span>{evt.action}</span>
                      <span className="text-slate-400">
                        {new Date(evt.timestamp).toLocaleTimeString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
