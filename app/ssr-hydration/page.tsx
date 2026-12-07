import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { makeQueryClient } from '@/lib/query/queryClient';
import { getMockDb } from '@/lib/server/mockDb';
import SsrHydratedClient from '@/components/query/SsrHydratedClient';

export const dynamic = 'force-dynamic';

export default async function SsrHydrationPage() {
  const queryClient = makeQueryClient();
  const db = getMockDb();
  const serverUsers = db.users;

  // Prefetch on the server directly into TanStack QueryClient
  await queryClient.prefetchQuery({
    queryKey: ['users', {}],
    queryFn: async () => serverUsers,
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SsrHydratedClient
        serverUsers={serverUsers}
        renderedAt={new Date().toLocaleTimeString()}
      />
    </HydrationBoundary>
  );
}
