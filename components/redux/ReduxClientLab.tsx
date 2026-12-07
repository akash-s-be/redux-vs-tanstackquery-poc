'use client';

import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/lib/redux/store';
import {
  addTriageTask,
  toggleTriageTask,
  removeTriageTask,
  undoClientState,
  redoClientState,
  jumpToPastIndex,
  setLiveSearchInput,
  TriageTask,
} from '@/lib/redux/clientLabSlice';
import { useGetActivityStreamQuery } from '@/lib/redux/extendedApi';
import {
  CheckSquare,
  History,
  Plus,
  Radio,
  RotateCcw,
  RotateCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';

export default function ReduxClientLab() {
  const dispatch = useAppDispatch();
  const { present, past, future, liveSearchInput, debouncedSearchEcho, listenerTriggerCount } =
    useAppSelector((s) => s.clientLab);
  const auditNotes = useAppSelector((s) => s.users.auditNotes);

  const [taskTitle, setTaskTitle] = useState('');
  const [priority, setPriority] = useState<TriageTask['priority']>('High');

  // Streaming RTK Query cache entry via onCacheEntryAdded
  const { data: streamData, isFetching: streamFetching } = useGetActivityStreamQuery();

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    dispatch(addTriageTask(taskTitle.trim(), priority));
    setTaskTitle('');
  };

  const pushManualStreamEvent = async () => {
    await fetch('/api/activity-stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        actor: 'Manual Trigger',
        action: 'emitted live server event',
        target: 'ActivityStream',
        severity: 'success',
      }),
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Deterministic Undo / Redo & Time-Travel */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-500" />
                Client State Undo/Redo &amp; Time-Travel
              </h3>
              <p className="text-xs text-slate-500">
                Uses <code>prepare</code> callbacks + immutable snapshot stacks — Redux&apos;s sweet spot.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={past.length === 0}
                onClick={() => dispatch(undoClientState())}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold disabled:opacity-40"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Undo ({past.length})
              </button>
              <button
                type="button"
                disabled={future.length === 0}
                onClick={() => dispatch(redoClientState())}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold disabled:opacity-40"
              >
                <RotateCw className="w-3.5 h-3.5" /> Redo ({future.length})
              </button>
            </div>
          </div>

          <form onSubmit={handleAddTask} className="flex gap-2">
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Add triage action item…"
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <select
              aria-label="Task priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TriageTask['priority'])}
              className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>

          <ul className="space-y-2">
            {present.tasks.map((task) => (
              <li
                key={task.id}
                className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40"
              >
                <button
                  type="button"
                  onClick={() => dispatch(toggleTriageTask(task.id))}
                  className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                >
                  <CheckSquare
                    className={`w-4 h-4 shrink-0 ${
                      task.done ? 'text-emerald-500' : 'text-slate-400'
                    }`}
                  />
                  <span className={`text-sm truncate ${task.done ? 'line-through text-slate-400' : ''}`}>
                    {task.title}
                  </span>
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-semibold">
                    {task.priority}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${task.title}`}
                    onClick={() => dispatch(removeTriageTask(task.id))}
                    className="p-1 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {past.length > 0 && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="text-[11px] font-semibold uppercase text-slate-400 mb-2">
                Time-Travel Snapshots (click to jump)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {past.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => dispatch(jumpToPastIndex(idx))}
                    className="px-2 py-1 rounded text-[11px] font-mono bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950"
                  >
                    Snapshot #{idx + 1}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 2. Listener Middleware & Streaming Cache */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-500" />
              <code>createListenerMiddleware</code> Reactive Debounce
            </h3>
            <p className="text-xs text-slate-500">
              Typing cancels active listeners (<code>cancelActiveListeners()</code>) and waits 350ms before dispatching the debounced echo.
            </p>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="search"
                value={liveSearchInput}
                onChange={(e) => dispatch(setLiveSearchInput(e.target.value))}
                placeholder="Type rapidly to test listener cancellation…"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div className="flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-lg font-mono">
              <span>Debounced echo: &quot;{debouncedSearchEcho || '—'}&quot;</span>
              <span className="text-purple-600 dark:text-purple-300">
                Fired: {listenerTriggerCount}x
              </span>
            </div>

            {auditNotes.length > 0 && (
              <div className="pt-2 space-y-1">
                <div className="text-[11px] font-semibold uppercase text-slate-400">
                  Cross-Slice Mutation Audit (via Listener Matcher)
                </div>
                {auditNotes.slice(0, 3).map((note) => (
                  <div key={note.id} className="text-xs text-slate-600 dark:text-slate-300 flex justify-between">
                    <span>{note.text}</span>
                    <span className="text-slate-400 font-mono">{note.createdAt}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />
                  RTK Query <code>onCacheEntryAdded</code> Stream
                </h3>
                <p className="text-xs text-slate-500">
                  Streams live delta patches straight into the RTK cache every 5.5s without polling HTTP.
                </p>
              </div>
              <button
                type="button"
                onClick={pushManualStreamEvent}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Push Event
              </button>
            </div>

            <div className="max-h-44 overflow-y-auto space-y-1.5 text-xs">
              {streamFetching && !streamData ? (
                <div className="text-slate-400 py-4 text-center">Connecting stream…</div>
              ) : (
                streamData?.events.slice(0, 6).map((evt) => (
                  <div
                    key={evt.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60"
                  >
                    <span>
                      <strong>{evt.actor}</strong> {evt.action}{' '}
                      <code className="text-indigo-600 dark:text-indigo-400">{evt.target}</code>
                    </span>
                    <span className="text-slate-400 font-mono">
                      {new Date(evt.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
