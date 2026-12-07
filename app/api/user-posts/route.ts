import { NextRequest, NextResponse } from 'next/server';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const MOCK_POSTS: Record<string, { id: number; title: string; category: string; views: number; likes: number; publishedAt: string }[]> = {
  '1': [
    { id: 101, title: 'Understanding React Server Components & Hydration', category: 'Architecture', views: 4210, likes: 185, publishedAt: '2026-10-12' },
    { id: 102, title: 'Why TanStack Query Excels at Server State Caching', category: 'Caching', views: 5840, likes: 312, publishedAt: '2026-11-04' },
  ],
  '2': [
    { id: 201, title: 'Deterministic Client State with Redux Toolkit', category: 'State', views: 2940, likes: 140, publishedAt: '2026-10-28' },
    { id: 202, title: 'RTK Query Tag Invalidation Deep Dive', category: 'Caching', views: 3150, likes: 198, publishedAt: '2026-11-18' },
  ],
  '3': [
    { id: 301, title: 'Accessible Data Tables with Container Queries', category: 'Design Systems', views: 1980, likes: 96, publishedAt: '2026-11-09' },
  ],
  '4': [
    { id: 401, title: 'AbortSignal & Request Cancellation Patterns', category: 'Reliability', views: 2670, likes: 154, publishedAt: '2026-11-22' },
  ],
};

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const customDelay = Number.parseInt(url.searchParams.get('delay') ?? '600', 10);
  await delay(Number.isNaN(customDelay) ? 600 : Math.min(customDelay, 4000));

  const userId = url.searchParams.get('userId');
  if (!userId) {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 });
  }

  const posts = MOCK_POSTS[userId] || [
    {
      id: Number(userId.replace(/\D/g, '') || 9) * 100 + 1,
      title: `Field Notes from User ${userId}`,
      category: 'Engineering',
      views: 1120 + userId.length * 170,
      likes: 64 + userId.length * 12,
      publishedAt: '2026-11-25',
    },
    {
      id: Number(userId.replace(/\D/g, '') || 9) * 100 + 2,
      title: 'Optimistic UI & Rollback Guarantees',
      category: 'UX Patterns',
      views: 1840 + userId.length * 95,
      likes: 91 + userId.length * 8,
      publishedAt: '2026-12-01',
    },
  ];

  return NextResponse.json({ userId, posts });
}
