import {
  queryOptions,
  infiniteQueryOptions,
  keepPreviousData,
} from '@tanstack/react-query';
import {
  ActivityEvent,
  HeavyDashboardData,
  PaginatedUsersResponse,
  User,
  UserDetail,
  UserPost,
  UserProject,
} from '@/lib/types';
import { trackedFetch } from '@/lib/telemetry';

export interface UsersFilter {
  role?: string;
  search?: string;
  delayMs?: number;
}

export const usersQueryOptions = (filters?: UsersFilter) =>
  queryOptions({
    queryKey: ['users', filters ?? {}] as const,
    queryFn: async ({ signal }) => {
      const qs = new URLSearchParams();
      if (filters?.role && filters.role !== 'All') qs.set('role', filters.role);
      if (filters?.search) qs.set('search', filters.search);
      if (filters?.delayMs !== undefined) qs.set('delay', String(filters.delayMs));
      const url = `/api/users${qs.toString() ? `?${qs.toString()}` : ''}`;

      const response = await trackedFetch(url, { signal }, 'TanStack Query', 'usersQueryOptions');
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to fetch users');
      }
      return (await response.json()) as User[];
    },
  });

export const userDetailQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ['users', 'detail', id] as const,
    queryFn: async ({ signal }) => {
      const response = await trackedFetch(
        `/api/users/${encodeURIComponent(id)}`,
        { signal },
        'TanStack Query',
        `detail(${id})`
      );
      if (!response.ok) {
        throw new Error('Failed to load user details');
      }
      return (await response.json()) as UserDetail;
    },
    enabled: Boolean(id),
  });

export const paginatedUsersQueryOptions = ({
  page,
  limit = 6,
  role = 'All',
  search = '',
}: {
  page: number;
  limit?: number;
  role?: string;
  search?: string;
}) =>
  queryOptions({
    queryKey: ['users', 'paginated', { page, limit, role, search }] as const,
    queryFn: async ({ signal }) => {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        role,
        search,
      });
      const response = await trackedFetch(
        `/api/users/paginated?${qs.toString()}`,
        { signal },
        'TanStack Query',
        `page=${page}`
      );
      if (!response.ok) throw new Error('Failed to fetch paginated users');
      return (await response.json()) as PaginatedUsersResponse;
    },
    placeholderData: keepPreviousData,
  });

export const infiniteUsersQueryOptions = ({
  role = 'All',
  maxPages,
}: {
  role?: string;
  maxPages?: number;
}) =>
  infiniteQueryOptions({
    queryKey: ['users', 'infinite', { role, maxPages: maxPages ?? 'all' }] as const,
    initialPageParam: 1,
    ...(maxPages ? { maxPages } : {}),
    queryFn: async ({ pageParam, signal }) => {
      const response = await trackedFetch(
        `/api/users/paginated?page=${pageParam}&limit=6&role=${encodeURIComponent(role)}`,
        { signal },
        'TanStack Query',
        `infinite page=${pageParam}`
      );
      if (!response.ok) throw new Error('Failed to fetch infinite users page');
      return (await response.json()) as PaginatedUsersResponse;
    },
    getNextPageParam: (lastPage) => lastPage.nextId ?? undefined,
    getPreviousPageParam: (firstPage) => firstPage.prevId ?? undefined,
  });

export const userPostsQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ['user-posts', userId] as const,
    queryFn: async ({ signal }) => {
      const response = await trackedFetch(
        `/api/user-posts?userId=${encodeURIComponent(userId)}`,
        { signal },
        'TanStack Query',
        `posts(${userId})`
      );
      if (!response.ok) throw new Error('Failed to fetch posts');
      return (await response.json()) as { userId: string; posts: UserPost[] };
    },
    enabled: Boolean(userId),
  });

export const userProjectsQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ['user-projects', userId] as const,
    queryFn: async ({ signal }) => {
      const response = await trackedFetch(
        `/api/projects?userId=${encodeURIComponent(userId)}`,
        { signal },
        'TanStack Query',
        `projects(${userId})`
      );
      if (!response.ok) throw new Error('Failed to fetch projects');
      return (await response.json()) as { userId: string; projects: UserProject[] };
    },
    enabled: Boolean(userId),
  });

export const heavyDashboardQueryOptions = () =>
  queryOptions({
    queryKey: ['heavy-dashboard'] as const,
    queryFn: async ({ signal }) => {
      const response = await trackedFetch(
        '/api/heavy-dashboard',
        { signal },
        'TanStack Query',
        'heavy-dashboard'
      );
      if (!response.ok) throw new Error('Failed to fetch heavy dashboard');
      return (await response.json()) as HeavyDashboardData;
    },
  });

export const activityStreamQueryOptions = () =>
  queryOptions({
    queryKey: ['activity-stream'] as const,
    queryFn: async ({ signal }) => {
      const response = await trackedFetch(
        '/api/activity-stream',
        { signal },
        'TanStack Query',
        'activity-stream'
      );
      if (!response.ok) throw new Error('Failed to fetch activity stream');
      return (await response.json()) as { events: ActivityEvent[]; serverTime: string };
    },
  });
