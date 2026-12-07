import { NetworkLogEntry, ReduxActionLogEntry, TelemetryEngine } from '@/lib/types';

export interface ToastNotice {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
  engine?: TelemetryEngine | 'Redux Middleware';
  timestamp: string;
}

type Listener = () => void;

class TelemetryBus {
  private networkLogs: NetworkLogEntry[] = [];
  private reduxActions: ReduxActionLogEntry[] = [];
  private toasts: ToastNotice[] = [];
  private listeners = new Set<Listener>();
  private snapshotCache: {
    networkLogs: NetworkLogEntry[];
    reduxActions: ReduxActionLogEntry[];
    toasts: ToastNotice[];
  } = {
    networkLogs: [],
    reduxActions: [],
    toasts: [],
  };

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private emit() {
    this.snapshotCache = {
      networkLogs: this.networkLogs,
      reduxActions: this.reduxActions,
      toasts: this.toasts,
    };
    this.listeners.forEach((l) => l());
  }

  getSnapshot = () => this.snapshotCache;

  startNetworkRequest(entry: Omit<NetworkLogEntry, 'durationMs' | 'status' | 'startedAt'> & { id: string }) {
    const newEntry: NetworkLogEntry = {
      ...entry,
      status: 'PENDING',
      durationMs: 0,
      startedAt: new Date().toLocaleTimeString(),
    };
    this.networkLogs = [newEntry, ...this.networkLogs].slice(0, 80);
    this.emit();
  }

  finishNetworkRequest(
    id: string,
    status: NetworkLogEntry['status'],
    durationMs: number,
    note?: string
  ) {
    this.networkLogs = this.networkLogs.map((item) =>
      item.id === id
        ? { ...item, status, durationMs: Math.round(durationMs), note: note ?? item.note }
        : item
    );
    this.emit();
  }

  clearNetworkLogs() {
    this.networkLogs = [];
    this.emit();
  }

  logReduxAction(entry: Omit<ReduxActionLogEntry, 'id' | 'timestamp'>) {
    const newAction: ReduxActionLogEntry = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString(),
      ...entry,
    };
    this.reduxActions = [newAction, ...this.reduxActions].slice(0, 100);
    this.emit();
  }

  clearReduxActions() {
    this.reduxActions = [];
    this.emit();
  }

  pushToast(toast: Omit<ToastNotice, 'id' | 'timestamp'>) {
    const item: ToastNotice = {
      id: `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString(),
      ...toast,
    };
    this.toasts = [item, ...this.toasts].slice(0, 5);
    this.emit();
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        this.dismissToast(item.id);
      }, 4500);
    }
  }

  dismissToast(id: string) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.emit();
  }
}

export const telemetryBus = new TelemetryBus();

export async function trackedFetch(
  input: string,
  init: RequestInit | undefined,
  engine: TelemetryEngine,
  note?: string
): Promise<Response> {
  const id = `net-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const method = (init?.method ?? 'GET').toUpperCase();
  const started = performance.now();

  telemetryBus.startNetworkRequest({
    id,
    url: input,
    method,
    engine,
    note,
  });

  try {
    const response = await fetch(input, init);
    const duration = performance.now() - started;
    telemetryBus.finishNetworkRequest(id, response.status, duration, note);
    return response;
  } catch (err) {
    const duration = performance.now() - started;
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    telemetryBus.finishNetworkRequest(
      id,
      isAbort ? 'ABORTED' : 'ERROR',
      duration,
      isAbort ? 'Cancelled via AbortSignal' : (err as Error)?.message
    );
    throw err;
  }
}
