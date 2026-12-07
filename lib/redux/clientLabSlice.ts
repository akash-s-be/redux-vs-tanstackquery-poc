import { createSlice, PayloadAction, nanoid } from '@reduxjs/toolkit';

export interface TriageTask {
  id: string;
  title: string;
  priority: 'Low' | 'Medium' | 'High';
  done: boolean;
}

export interface ClientSnapshot {
  tasks: TriageTask[];
  activePolicy: string;
  selectedTab: string;
}

interface ClientLabState {
  present: ClientSnapshot;
  past: ClientSnapshot[];
  future: ClientSnapshot[];
  debouncedSearchEcho: string;
  liveSearchInput: string;
  listenerTriggerCount: number;
}

const initialPresent: ClientSnapshot = {
  tasks: [
    { id: 't-1', title: 'Audit optimistic mutation rollback paths', priority: 'High', done: true },
    { id: 't-2', title: 'Configure createEntityAdapter sortComparer', priority: 'Medium', done: false },
    { id: 't-3', title: 'Test offline mutation queue sync', priority: 'High', done: false },
  ],
  activePolicy: 'stale-while-revalidate',
  selectedTab: 'rtk-query',
};

const initialState: ClientLabState = {
  present: initialPresent,
  past: [],
  future: [],
  debouncedSearchEcho: '',
  liveSearchInput: '',
  listenerTriggerCount: 0,
};

function commitHistory(state: ClientLabState) {
  state.past.push(JSON.parse(JSON.stringify(state.present)));
  if (state.past.length > 20) state.past.shift();
  state.future = [];
}

const clientLabSlice = createSlice({
  name: 'clientLab',
  initialState,
  reducers: {
    addTriageTask: {
      reducer(state, action: PayloadAction<TriageTask>) {
        commitHistory(state);
        state.present.tasks.unshift(action.payload);
      },
      prepare(title: string, priority: TriageTask['priority']) {
        return {
          payload: {
            id: nanoid(6),
            title,
            priority,
            done: false,
          },
        };
      },
    },
    toggleTriageTask(state, action: PayloadAction<string>) {
      const target = state.present.tasks.find((t) => t.id === action.payload);
      if (!target) return;
      commitHistory(state);
      target.done = !target.done;
    },
    removeTriageTask(state, action: PayloadAction<string>) {
      commitHistory(state);
      state.present.tasks = state.present.tasks.filter((t) => t.id !== action.payload);
    },
    setActivePolicy(state, action: PayloadAction<string>) {
      commitHistory(state);
      state.present.activePolicy = action.payload;
    },
    undoClientState(state) {
      const previous = state.past.pop();
      if (!previous) return;
      state.future.unshift(JSON.parse(JSON.stringify(state.present)));
      state.present = previous;
    },
    redoClientState(state) {
      const next = state.future.shift();
      if (!next) return;
      state.past.push(JSON.parse(JSON.stringify(state.present)));
      state.present = next;
    },
    jumpToPastIndex(state, action: PayloadAction<number>) {
      const idx = action.payload;
      if (idx < 0 || idx >= state.past.length) return;
      const target = state.past[idx];
      const newFuture = [
        ...state.past.slice(idx + 1),
        JSON.parse(JSON.stringify(state.present)),
        ...state.future,
      ];
      state.past = state.past.slice(0, idx);
      state.present = JSON.parse(JSON.stringify(target));
      state.future = newFuture;
    },
    setLiveSearchInput(state, action: PayloadAction<string>) {
      state.liveSearchInput = action.payload;
    },
    setDebouncedSearchEcho(state, action: PayloadAction<string>) {
      state.debouncedSearchEcho = action.payload;
      state.listenerTriggerCount += 1;
    },
  },
});

export const {
  addTriageTask,
  toggleTriageTask,
  removeTriageTask,
  setActivePolicy,
  undoClientState,
  redoClientState,
  jumpToPastIndex,
  setLiveSearchInput,
  setDebouncedSearchEcho,
} = clientLabSlice.actions;

export default clientLabSlice.reducer;
