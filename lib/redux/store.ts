import { configureStore, Middleware } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { useDispatch, useSelector, TypedUseSelectorHook } from 'react-redux';
import userReducer from './userSlice';
import clientLabReducer from './clientLabSlice';
import { userApi } from './apiSlice';
import { listenerMiddleware } from './listenerMiddleware';
import { telemetryBus } from '@/lib/telemetry';

const telemetryActionMiddleware: Middleware = () => (next) => (action) => {
  const started = performance.now();
  const result = next(action);
  const durationMs = Number((performance.now() - started).toFixed(2));

  if (typeof action === 'object' && action !== null && 'type' in action) {
    const typedAction = action as { type: string; payload?: unknown };
    let preview = '';
    try {
      if (typedAction.payload !== undefined) {
        const raw = JSON.stringify(typedAction.payload);
        preview = raw.length > 90 ? `${raw.slice(0, 90)}…` : raw;
      }
    } catch {
      preview = '[unserializable]';
    }
    telemetryBus.logReduxAction({
      type: typedAction.type,
      payloadPreview: preview || 'void',
      durationMs,
    });
  }

  return result;
};

export function makeStore(preloadedState?: Partial<{ users: ReturnType<typeof userReducer> }>) {
  const storeInstance = configureStore({
    reducer: {
      users: userReducer,
      clientLab: clientLabReducer,
      [userApi.reducerPath]: userApi.reducer,
    },
    preloadedState,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware()
        .prepend(listenerMiddleware.middleware)
        .concat(userApi.middleware, telemetryActionMiddleware),
  });

  setupListeners(storeInstance.dispatch);
  return storeInstance;
}

export const store = makeStore();

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
