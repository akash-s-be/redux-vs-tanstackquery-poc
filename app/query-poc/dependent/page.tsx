'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueries } from '@tanstack/react-query';
import {
  usersQueryOptions,
  userPostsQueryOptions,
  userProjectsQueryOptions,
} from '@/lib/query/queryOptions';
import { User } from '@/lib/types';
import { ArrowLeft, AlertCircle, FileText, FolderKanban, Eye, ThumbsUp } from 'lucide-react';

export default function DependentQueryPage() {
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const { data: users, isLoading: usersLoading } = useQuery(usersQueryOptions());

  // Dependent Waterfall -> fires Posts & Projects in parallel once selectedUser is truthy
  const [postsQuery, projectsQuery] = useQueries({
    queries: [
      userPostsQueryOptions(selectedUser?.id ?? ''),
      userProjectsQueryOptions(selectedUser?.id ?? ''),
    ],
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex items-center gap-3">
        <Link
          href="/query-poc"
          aria-label="Back to TanStack Query Suite"
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-emerald-600"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Dependent Waterfall + Parallel Fan-Out
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Step 1 fetches users. Selecting an author enables both Posts and Projects queries simultaneously via <code>enabled: Boolean(userId)</code>.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 1. Author Selection */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 font-semibold text-sm">
            1. Select an Author
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {usersLoading ? (
              <div className="p-6 text-center text-xs text-slate-400">Loading authors…</div>
            ) : (
              users?.slice(0, 6).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setSelectedUser(u)}
                  className={`w-full text-left px-5 py-3.5 transition-colors border-l-4 ${
                    selectedUser?.id === u.id
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500'
                      : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="font-semibold text-sm">{u.name}</div>
                  <div className="text-xs text-slate-500">{u.email}</div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* 2. Posts + Projects */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 font-semibold text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-500" /> 2A. Author Posts
            </div>
            <div className="p-5">
              {!selectedUser ? (
                <div className="text-center text-slate-400 py-10 text-xs flex flex-col items-center gap-2">
                  <AlertCircle className="w-6 h-6 text-amber-500" />
                  Query disabled until author selected.
                </div>
              ) : postsQuery.isFetching && !postsQuery.data ? (
                <div className="text-center text-xs text-slate-400 py-10 animate-pulse">
                  Fetching posts…
                </div>
              ) : (
                <div className="space-y-3">
                  {postsQuery.data?.posts.map((post) => (
                    <div key={post.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                      <div className="font-semibold text-sm">{post.title}</div>
                      <div className="flex items-center gap-4 mt-1.5 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" /> {post.views.toLocaleString()}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp className="w-3.5 h-3.5" /> {post.likes}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 font-semibold text-sm flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-sky-500" /> 2B. Author Projects
            </div>
            <div className="p-5">
              {!selectedUser ? (
                <div className="text-center text-slate-400 py-10 text-xs flex flex-col items-center gap-2">
                  <AlertCircle className="w-6 h-6 text-amber-500" />
                  Query disabled until author selected.
                </div>
              ) : projectsQuery.isFetching && !projectsQuery.data ? (
                <div className="text-center text-xs text-slate-400 py-10 animate-pulse">
                  Fetching projects…
                </div>
              ) : (
                <div className="space-y-3">
                  {projectsQuery.data?.projects.map((proj) => (
                    <div key={proj.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm">{proj.name}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                          {proj.status}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-sky-500" style={{ width: `${proj.progress}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
