import { NextRequest, NextResponse } from 'next/server';
import { getUserDetailById } from '@/lib/server/mockDb';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const url = new URL(request.url);
  const customDelay = Number.parseInt(url.searchParams.get('delay') ?? '700', 10);
  await delay(Number.isNaN(customDelay) ? 700 : Math.min(customDelay, 4000));

  const detail = getUserDetailById(id);
  if (!detail) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  return NextResponse.json(detail, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
