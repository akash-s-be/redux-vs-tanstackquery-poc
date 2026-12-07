import {
  createSlice,
  createAsyncThunk,
  createEntityAdapter,
  createSelector,
  PayloadAction,
  nanoid,
} from '@reduxjs/toolkit';
import { User, NewUser, UpdateUserPayload } from '@/lib/types';
import { trackedFetch } from '@/lib/telemetry';

export const usersAdapter = createEntityAdapter<User>({
  sortComparer: (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
});

export interface AuditNote {
  id: string;
  text: string;
  createdAt: string;
}

interface ExtraUserState {
  isLoading: boolean;
  isMutating: boolean;
  error: string | null;
  lastFetchedAt: string | null;
  roleFilter: string;
  searchFilter: string;
  fetchCount: number;
  dedupBlockedCount: number;
  auditNotes: AuditNote[];
}

const initialState = usersAdapter.getInitialState<ExtraUserState>({
  isLoading: false,
  isMutating: false,
  error: null,
  lastFetchedAt: null,
  roleFilter: 'All',
  searchFilter: '',
  fetchCount: 0,
  dedupBlockedCount: 0,
  auditNotes: [],
});

export const fetchUsers = createAsyncThunk<
  User[],
  { force?: boolean; delayMs?: number } | void,
  { state: { users: typeof initialState }; rejectValue: string }
>(
  'users/fetchUsers',
  async (arg, { signal, rejectWithValue }) => {
    try {
      const delayParam = arg && typeof arg === 'object' && arg.delayMs !== undefined ? `?delay=${arg.delayMs}` : '';
      const response = await trackedFetch(
        `/api/users${delayParam}`,
        { signal },
        'Redux Thunk',
        'createAsyncThunk + AbortSignal'
      );
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        return rejectWithValue(body.error || `HTTP ${response.status} fetching users`);
      }
      return (await response.json()) as User[];
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return rejectWithValue('Request cancelled via AbortSignal');
      }
      return rejectWithValue((err as Error).message || 'Network failure');
    }
  },
  {
    condition: (arg, { getState }) => {
      if (arg && typeof arg === 'object' && arg.force) return true;
      const { users } = getState();
      if (users.isLoading) {
        return false; // Deduplicates concurrent dispatch calls!
      }
      return true;
    },
  }
);

export const addUser = createAsyncThunk<
  User,
  NewUser & { simulateFail?: boolean },
  { rejectValue: string }
>('users/addUser', async ({ simulateFail, ...newUser }, { rejectWithValue }) => {
  try {
    const response = await trackedFetch(
      `/api/users${simulateFail ? '?fail=true' : ''}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser),
      },
      'Redux Thunk',
      simulateFail ? 'POST (Simulated 500)' : 'POST create user'
    );
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      return rejectWithValue(body.error || 'Failed to add user');
    }
    return (await response.json()) as User;
  } catch (err) {
    return rejectWithValue((err as Error).message || 'Failed to add user');
  }
});

export const updateUserThunk = createAsyncThunk<
  User,
  UpdateUserPayload & { simulateFail?: boolean },
  { rejectValue: string }
>('users/updateUser', async ({ simulateFail, ...payload }, { rejectWithValue }) => {
  try {
    const response = await trackedFetch(
      `/api/users${simulateFail ? '?fail=true' : ''}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      'Redux Thunk',
      'PATCH update user'
    );
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      return rejectWithValue(body.error || 'Failed to update user');
    }
    return (await response.json()) as User;
  } catch (err) {
    return rejectWithValue((err as Error).message || 'Failed to update user');
  }
});

export const deleteUser = createAsyncThunk<
  string,
  { id: string; simulateFail?: boolean },
  { rejectValue: string }
>('users/deleteUser', async ({ id, simulateFail }, { rejectWithValue }) => {
  try {
    const response = await trackedFetch(
      `/api/users?id=${encodeURIComponent(id)}${simulateFail ? '&fail=true' : ''}`,
      { method: 'DELETE' },
      'Redux Thunk',
      'DELETE user'
    );
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      return rejectWithValue(body.error || 'Failed to delete user');
    }
    return id;
  } catch (err) {
    return rejectWithValue((err as Error).message || 'Failed to delete user');
  }
});

const userSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {
    setRoleFilter(state, action: PayloadAction<string>) {
      state.roleFilter = action.payload;
    },
    setSearchFilter(state, action: PayloadAction<string>) {
      state.searchFilter = action.payload;
    },
    recordDedupBlocked(state) {
      state.dedupBlockedCount += 1;
    },
    addAuditNote: {
      reducer(state, action: PayloadAction<AuditNote>) {
        state.auditNotes.unshift(action.payload);
        state.auditNotes = state.auditNotes.slice(0, 8);
      },
      prepare(text: string) {
        return {
          payload: {
            id: nanoid(),
            text,
            createdAt: new Date().toLocaleTimeString(),
          },
        };
      },
    },
    hydratePreloadedUsers(state, action: PayloadAction<User[]>) {
      usersAdapter.setAll(state, action.payload);
      state.lastFetchedAt = new Date().toISOString();
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.isLoading = false;
        state.fetchCount += 1;
        state.lastFetchedAt = new Date().toISOString();
        usersAdapter.setAll(state, action.payload);
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || action.error.message || 'Failed to fetch users';
      })
      .addCase(addUser.pending, (state) => {
        state.isMutating = true;
        state.error = null;
      })
      .addCase(addUser.fulfilled, (state, action) => {
        state.isMutating = false;
        usersAdapter.upsertOne(state, action.payload);
      })
      .addCase(addUser.rejected, (state, action) => {
        state.isMutating = false;
        state.error = action.payload || action.error.message || 'Failed to add user';
      })
      .addCase(updateUserThunk.pending, (state) => {
        state.isMutating = true;
      })
      .addCase(updateUserThunk.fulfilled, (state, action) => {
        state.isMutating = false;
        usersAdapter.upsertOne(state, action.payload);
      })
      .addCase(updateUserThunk.rejected, (state, action) => {
        state.isMutating = false;
        state.error = action.payload || action.error.message || 'Failed to update user';
      })
      .addCase(deleteUser.pending, (state) => {
        state.isMutating = true;
      })
      .addCase(deleteUser.fulfilled, (state, action) => {
        state.isMutating = false;
        usersAdapter.removeOne(state, action.payload);
      })
      .addCase(deleteUser.rejected, (state, action) => {
        state.isMutating = false;
        state.error = action.payload || action.error.message || 'Failed to delete user';
      });
  },
});

export const {
  setRoleFilter,
  setSearchFilter,
  recordDedupBlocked,
  addAuditNote,
  hydratePreloadedUsers,
} = userSlice.actions;

// EntityAdapter Selectors + Memoized Reselect Selectors
export const userEntitySelectors = usersAdapter.getSelectors(
  (state: { users: typeof initialState }) => state.users
);

export const selectRoleFilter = (state: { users: typeof initialState }) => state.users.roleFilter;
export const selectSearchFilter = (state: { users: typeof initialState }) => state.users.searchFilter;

export const selectFilteredUsers = createSelector(
  [userEntitySelectors.selectAll, selectRoleFilter, selectSearchFilter],
  (allUsers, roleFilter, searchFilter) => {
    const q = searchFilter.trim().toLowerCase();
    return allUsers.filter((u) => {
      const matchesRole = roleFilter === 'All' || u.role === roleFilter;
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.department ?? '').toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }
);

export const selectRoleDistribution = createSelector(
  [userEntitySelectors.selectAll],
  (allUsers) => {
    return allUsers.reduce<Record<string, number>>((acc, user) => {
      acc[user.role] = (acc[user.role] ?? 0) + 1;
      return acc;
    }, {});
  }
);

export default userSlice.reducer;
