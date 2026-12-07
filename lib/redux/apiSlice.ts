import {
  createApi,
  fetchBaseQuery,
  retry,
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { User, UserDetail, NewUser, UpdateUserPayload } from '@/lib/types';
import { telemetryBus } from '@/lib/telemetry';

const rawBaseQuery = fetchBaseQuery({ baseUrl: '/api' });

const instrumentedBaseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions
) => {
  const url = typeof args === 'string' ? args : args.url;
  const method = typeof args === 'string' ? 'GET' : (args.method ?? 'GET');
  const id = `rtkq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const started = performance.now();

  telemetryBus.startNetworkRequest({
    id,
    url: `/api${url.startsWith('/') ? url : `/${url}`}`,
    method: method.toUpperCase(),
    engine: 'RTK Query',
    note: api.endpoint,
  });

  const result = await rawBaseQuery(args, api, extraOptions);
  const duration = performance.now() - started;

  if (result.error) {
    const status =
      typeof result.error.status === 'number' ? result.error.status : 'ERROR';
    telemetryBus.finishNetworkRequest(id, status, duration, `${api.endpoint} (error)`);
  } else {
    telemetryBus.finishNetworkRequest(
      id,
      result.meta?.response?.status ?? 200,
      duration,
      api.endpoint
    );
  }

  return result;
};

// Retry wrapper: retries up to 2 times when endpoint opts in via extraOptions or default flaky handling
const baseQueryWithRetry = retry(instrumentedBaseQuery, {
  maxRetries: 0, // Default 0; flaky endpoint overrides via extraOptions: { maxRetries: 2 }
});

export const userApi = createApi({
  reducerPath: 'userApi',
  baseQuery: baseQueryWithRetry,
  tagTypes: ['Users', 'UserDetail', 'Posts', 'Projects', 'Dashboard', 'Activity'],
  keepUnusedDataFor: 60,
  refetchOnFocus: true,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    getUsers: builder.query<User[], { role?: string; search?: string } | void>({
      query: (params) => {
        if (!params) return '/users';
        const qs = new URLSearchParams();
        if (params.role && params.role !== 'All') qs.set('role', params.role);
        if (params.search) qs.set('search', params.search);
        const qStr = qs.toString();
        return qStr ? `/users?${qStr}` : '/users';
      },
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Users' as const, id })),
              { type: 'Users', id: 'LIST' },
            ]
          : [{ type: 'Users', id: 'LIST' }],
    }),

    getUserById: builder.query<UserDetail, string>({
      query: (id) => `/users/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'UserDetail', id }],
    }),

    addUser: builder.mutation<User, NewUser & { simulateFail?: boolean }>({
      query: ({ simulateFail, ...newUser }) => ({
        url: `/users${simulateFail ? '?fail=true' : ''}`,
        method: 'POST',
        body: newUser,
      }),
      // Optimistic Update + Automatic Rollback on Error
      async onQueryStarted(newUser, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          userApi.util.updateQueryData('getUsers', undefined, (draft) => {
            draft.unshift({
              id: `optimistic-${Date.now()}`,
              name: newUser.name,
              email: newUser.email,
              role: newUser.role,
              department: newUser.department ?? 'Engineering',
              status: newUser.status ?? 'Active',
              createdAt: new Date().toISOString(),
            });
          })
        );
        try {
          await queryFulfilled;
          telemetryBus.pushToast({
            title: 'RTK Query Optimistic Add',
            description: `Synced "${newUser.name}" with server cache.`,
            variant: 'success',
            engine: 'RTK Query',
          });
        } catch {
          patchResult.undo();
          telemetryBus.pushToast({
            title: 'RTK Query Rollback Executed',
            description: `Server rejected "${newUser.name}" — patchResult.undo() restored cache.`,
            variant: 'error',
            engine: 'RTK Query',
          });
        }
      },
      invalidatesTags: [{ type: 'Users', id: 'LIST' }],
    }),

    updateUser: builder.mutation<User, UpdateUserPayload & { simulateFail?: boolean }>({
      query: ({ simulateFail, ...body }) => ({
        url: `/users${simulateFail ? '?fail=true' : ''}`,
        method: 'PATCH',
        body,
      }),
      async onQueryStarted(patch, { dispatch, queryFulfilled }) {
        const patchList = dispatch(
          userApi.util.updateQueryData('getUsers', undefined, (draft) => {
            const target = draft.find((u) => u.id === patch.id);
            if (target) {
              Object.assign(target, patch);
            }
          })
        );
        try {
          await queryFulfilled;
        } catch {
          patchList.undo();
          telemetryBus.pushToast({
            title: 'RTK Query Patch Rolled Back',
            description: 'Role update failed on server; reverted optimistic UI.',
            variant: 'error',
            engine: 'RTK Query',
          });
        }
      },
      invalidatesTags: (_res, _err, arg) => [
        { type: 'Users', id: arg.id },
        { type: 'UserDetail', id: arg.id },
      ],
    }),

    deleteUser: builder.mutation<
      { success: boolean; id: string },
      { id: string; simulateFail?: boolean }
    >({
      query: ({ id, simulateFail }) => ({
        url: `/users?id=${encodeURIComponent(id)}${simulateFail ? '&fail=true' : ''}`,
        method: 'DELETE',
      }),
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          userApi.util.updateQueryData('getUsers', undefined, (draft) => {
            const idx = draft.findIndex((u) => u.id === id);
            if (idx !== -1) draft.splice(idx, 1);
          })
        );
        try {
          await queryFulfilled;
          telemetryBus.pushToast({
            title: 'RTK Query Optimistic Delete',
            description: `Removed user ${id}.`,
            variant: 'info',
            engine: 'RTK Query',
          });
        } catch {
          patchResult.undo();
          telemetryBus.pushToast({
            title: 'Delete Rollback Executed',
            description: `Server error deleting ${id}; restored user row.`,
            variant: 'error',
            engine: 'RTK Query',
          });
        }
      },
      invalidatesTags: (_res, _err, { id }) => [
        { type: 'Users', id },
        { type: 'Users', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetUsersQuery,
  useGetUserByIdQuery,
  useAddUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
  usePrefetch,
} = userApi;
