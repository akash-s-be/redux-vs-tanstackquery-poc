'use client';

import { useSyncExternalStore } from 'react';
import { telemetryBus } from '@/lib/telemetry';
import { CheckCircle2, AlertTriangle, Info, X, XCircle } from 'lucide-react';

export default function ToastStack() {
  const { toasts } = useSyncExternalStore(
    telemetryBus.subscribe,
    telemetryBus.getSnapshot,
    telemetryBus.getSnapshot
  );

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-16 right-4 z-50 flex flex-col gap-2 w-full max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const styles =
          toast.variant === 'success'
            ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-50'
            : toast.variant === 'error'
              ? 'border-rose-500/40 bg-rose-950/90 text-rose-50'
              : toast.variant === 'warning'
                ? 'border-amber-500/40 bg-amber-950/90 text-amber-50'
                : 'border-sky-500/40 bg-slate-900/95 text-slate-50';

        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'error'
              ? XCircle
              : toast.variant === 'warning'
                ? AlertTriangle
                : Info;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-xl border px-4 py-3 shadow-xl backdrop-blur-md flex items-start gap-3 transition-all ${styles}`}
          >
            <Icon className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm truncate">{toast.title}</span>
                {toast.engine && (
                  <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/10 font-mono">
                    {toast.engine}
                  </span>
                )}
              </div>
              {toast.description && (
                <p className="text-xs opacity-85 mt-0.5 break-words">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => telemetryBus.dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="opacity-70 hover:opacity-100 p-1 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
