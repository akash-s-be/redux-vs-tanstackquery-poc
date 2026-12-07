import { createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';
import {
  addUser,
  deleteUser,
  updateUserThunk,
  addAuditNote,
} from './userSlice';
import { setLiveSearchInput, setDebouncedSearchEcho } from './clientLabSlice';
import { telemetryBus } from '@/lib/telemetry';

export const listenerMiddleware = createListenerMiddleware();

// 1. Debounced reactive side-effect using cancelActiveListeners + delay
listenerMiddleware.startListening({
  actionCreator: setLiveSearchInput,
  effect: async (action, listenerApi) => {
    listenerApi.cancelActiveListeners();
    await listenerApi.delay(350);
    listenerApi.dispatch(setDebouncedSearchEcho(action.payload));
  },
});

// 2. Cross-slice reaction: Log audit note & emit toast when thunk mutations succeed
listenerMiddleware.startListening({
  matcher: isAnyOf(addUser.fulfilled, deleteUser.fulfilled, updateUserThunk.fulfilled),
  effect: async (action, listenerApi) => {
    let label = 'Updated workspace user';
    if (addUser.fulfilled.match(action)) {
      label = `Added user "${action.payload.name}"`;
    } else if (deleteUser.fulfilled.match(action)) {
      label = `Deleted user ID ${action.payload}`;
    } else if (updateUserThunk.fulfilled.match(action)) {
      label = `Updated user "${action.payload.name}"`;
    }

    listenerApi.dispatch(addAuditNote(`[ListenerMiddleware] ${label}`));
    telemetryBus.pushToast({
      title: 'Redux Listener Effect',
      description: label,
      variant: 'success',
      engine: 'Redux Middleware',
    });
  },
});

// 3. Error reaction: Toast when any thunk rejects
listenerMiddleware.startListening({
  matcher: isAnyOf(addUser.rejected, deleteUser.rejected, updateUserThunk.rejected),
  effect: async (action) => {
    let errMsg = 'Mutation rejected';
    if (
      addUser.rejected.match(action) ||
      deleteUser.rejected.match(action) ||
      updateUserThunk.rejected.match(action)
    ) {
      errMsg = action.payload || action.error.message || 'Mutation rejected';
    }
    telemetryBus.pushToast({
      title: 'Thunk Rejected (rejectWithValue)',
      description: errMsg,
      variant: 'error',
      engine: 'Redux Thunk',
    });
  },
});
