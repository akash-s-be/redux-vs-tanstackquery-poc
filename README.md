# StateLab POC — Redux Toolkit & RTK Query vs. TanStack Query v5

A comprehensive, interactive Next.js 16 (App Router) Proof of Concept comparing **Redux Toolkit + RTK Query** and **TanStack Query v5** side by side across client state, server caching, optimistic rollbacks, SSR hydration, and real-time telemetry.

## Architecture & Routes

- **`/` — Command Center & 4-Engine Deduplication Arena** ([app/page.tsx](app/page.tsx))
  - Live 4-Engine Race (`Raw useEffect` vs `Redux Thunk + condition` vs `RTK Query` vs `TanStack Query v5`) mounting 3 concurrent subscribers each.
  - Filterable 18-row Capability Coverage Matrix linking directly to live labs.
- **`/redux-poc` — Redux Toolkit 2.12 & RTK Query Suite** ([app/redux-poc/page.tsx](app/redux-poc/page.tsx))
  - **CRUD, Rollback & Selectors:** Toggle between RTK Query and `createAsyncThunk` + `createEntityAdapter`, `selectFromResult` / `createSelector` role metrics, `AbortSignal` thunk cancellation, and **Simulate Server 500** optimistic rollback (`onQueryStarted` + `patchResult.undo()`).
  - **Advanced RTK Query:** `builder.infiniteQuery` (`maxPages`), paginated cache (`keepUnusedDataFor`), dependent & parallel queries (`skipToken`), `usePrefetch`, `injectEndpoints`, and `retry()` baseQuery wrapper.
  - **Client State, Listeners & Stream:** Deterministic Undo/Redo + Snapshot Time-Travel (`prepare` callbacks), `createListenerMiddleware` debounced search (`cancelActiveListeners` + `delay`) & cross-slice audit matchers, and live `onCacheEntryAdded` cache patching.
  - **`/redux-poc/alt`:** Cross-route cache verification.
- **`/query-poc` — TanStack Query v5 Suite** ([app/query-poc/page.tsx](app/query-poc/page.tsx))
  - **SWR Playground & Seeded Cache:** Live controls for `staleTime`, `gcTime`, `refetchOnWindowFocus`, `refetchOnReconnect`, polling, optimistic `onMutate` + rollback on simulated 500s, `useIsFetching`, `useMutationState`, and `<dialog>` detail inspection seeded with `initialData` + `initialDataUpdatedAt`.
  - **`select`, Parallel `useQueries` & Cancellation:** 3 deduplicated widgets with `select` projections, dynamic `useQueries` with `combine`, and `AbortSignal` search cancellation (`queryClient.cancelQueries`).
  - **Suspense & Offline Queue:** `useSuspenseQuery` + `QueryErrorResetBoundary` + ErrorBoundary recovery, and `onlineManager` offline pause/resume mutation queueing.
  - **Dedicated Feature Routes:** `/query-poc/pagination`, `/query-poc/infinite` (bi-directional + `IntersectionObserver`), `/query-poc/dependent`, `/query-poc/retry`, `/query-poc/prefetching`, and `/query-poc/alt`.
- **`/ssr-hydration` — Next.js App Router SSR + Hydration** ([app/ssr-hydration/page.tsx](app/ssr-hydration/page.tsx))
  - Server-side `QueryClient` prefetch + `dehydrate()` + `<HydrationBoundary>` alongside Redux `EntityAdapter` preloaded state hydration.
- **`/sample-poc` — Naive `useEffect` Baseline** ([app/sample-poc/page.tsx](app/sample-poc/page.tsx))
  - Reference baseline contrasting manual `fetch` + `AbortController` boilerplate and lack of caching.
- **Persistent State & Network Observatory Dock** ([components/ObservatoryDock.tsx](components/ObservatoryDock.tsx))
  - Real-time HTTP Waterfall Log, live TanStack `QueryCache` Explorer (`Invalidate`, `Refetch`, `Cancel`, `Remove`), Redux Action Log + Undo/Redo controls, and global **Simulate Window Focus** / **Offline Mode** simulators.

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
