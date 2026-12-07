import { NextRequest, NextResponse } from 'next/server';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const customDelay = Number.parseInt(url.searchParams.get('delay') ?? '650', 10);
  await delay(Number.isNaN(customDelay) ? 650 : Math.min(customDelay, 4000));

  const userId = url.searchParams.get('userId');
  if (!userId) {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 });
  }

  return NextResponse.json({
    userId,
    projects: [
      {
        id: `proj-${userId}-1`,
        name: `Cache Mesh Alpha (${userId})`,
        status: 'Active',
        progress: 78,
        updatedAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
      },
      {
        id: `proj-${userId}-2`,
        name: `Sync Pipeline Beta (${userId})`,
        status: 'Completed',
        progress: 100,
        updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
      },
    ],
  });
}
