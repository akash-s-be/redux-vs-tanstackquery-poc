import { userApi } from './apiSlice';
import {
  ActivityEvent,
  HeavyDashboardData,
  PaginatedUsersResponse,
  UserPost,
  UserProject,
} from '@/lib/types';

export const extendedUserApi = userApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getPaginatedUsers: builder.query<
      PaginatedUsersResponse,
      { page: number; limit?: number; role?: string }
    >({
      query: ({ page, limit = 6, role = 'All' }) =>
        `/users/paginated?page=${page}&limit=${limit}&role=${encodeURIComponent(role)}`,
      keepUnusedDataFor: 60,
    }),

    // RTK Query v2.6+ native Infinite Query!
    getInfiniteUsers: builder.infiniteQuery<PaginatedUsersResponse, { role?: string }, number>({
      infiniteQueryOptions: {
        initialPageParam: 1,
        maxPages: 5,
        getNextPageParam: (lastPage) => lastPage.nextId ?? undefined,
        getPreviousPageParam: (firstPage) => firstPage.prevId ?? undefined,
      },
      query: ({ queryArg, pageParam }) =>
        `/users/paginated?page=${pageParam}&limit=6&role=${encodeURIComponent(queryArg.role ?? 'All')}`,
    }),

    getUserPosts: builder.query<{ userId: string; posts: UserPost[] }, string>({
      query: (userId) => `/user-posts?userId=${encodeURIComponent(userId)}`,
      providesTags: (_res, _err, userId) => [{ type: 'Posts', id: userId }],
    }),

    getUserProjects: builder.query<{ userId: string; projects: UserProject[] }, string>({
      query: (userId) => `/projects?userId=${encodeURIComponent(userId)}`,
      providesTags: (_res, _err, userId) => [{ type: 'Projects', id: userId }],
    }),

    getHeavyDashboard: builder.query<HeavyDashboardData, void>({
      query: () => '/heavy-dashboard',
      providesTags: ['Dashboard'],
    }),

    getFlakyRtk: builder.query<
      { message: string; attemptsRequired: number; currentAttempt: number },
      { key: string; mode?: string }
    >({
      query: ({ key, mode = 'fail-twice' }) =>
        `/flaky?key=${encodeURIComponent(key)}&mode=${encodeURIComponent(mode)}`,
      extraOptions: { maxRetries: 2 },
    }),

    // Demonstrates onCacheEntryAdded streaming/live cache patching!
    getActivityStream: builder.query<{ events: ActivityEvent[]; serverTime: string }, void>({
      query: () => '/activity-stream',
      providesTags: ['Activity'],
      async onCacheEntryAdded(_arg, { updateCachedData, cacheDataLoaded, cacheEntryRemoved }) {
        let timer: ReturnType<typeof setInterval> | null = null;
        try {
          await cacheDataLoaded;
          const samples = [
            { actor: 'RTK Stream', action: 'patched cache entry', target: 'onCacheEntryAdded', severity: 'info' as const },
            { actor: 'Cache Mesh', action: 'revalidated subscriber', target: 'Users:LIST', severity: 'success' as const },
            { actor: 'Listener Worker', action: 'flushed telemetry batch', target: 'Metrics', severity: 'info' as const },
          ];
          let idx = 0;
          timer = setInterval(() => {
            const sample = samples[idx % samples.length];
            idx += 1;
            updateCachedData((draft) => {
              draft.events.unshift({
                id: `stream-${Date.now()}`,
                ...sample,
                timestamp: new Date().toISOString(),
              });
              draft.events = draft.events.slice(0, 12);
              draft.serverTime = new Date().toISOString();
            });
          }, 5500);
        } catch {
          // cache entry removed before initial data loaded
        }
        await cacheEntryRemoved;
        if (timer) clearInterval(timer);
      },
    }),
  }),
});

export const {
  useGetPaginatedUsersQuery,
  useGetInfiniteUsersInfiniteQuery,
  useGetUserPostsQuery,
  useGetUserProjectsQuery,
  useGetHeavyDashboardQuery,
  useGetFlakyRtkQuery,
  useGetActivityStreamQuery,
  usePrefetch: useExtendedPrefetch,
} = extendedUserApi;
