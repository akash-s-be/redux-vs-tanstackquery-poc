import { NextRequest, NextResponse } from 'next/server';
import { getMockDb } from '@/lib/server/mockDb';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const customDelay = Number.parseInt(url.searchParams.get('delay') ?? '650', 10);
  await delay(Number.isNaN(customDelay) ? 650 : Math.max(0, Math.min(customDelay, 4000)));

  const db = getMockDb();
  const page = Math.max(1, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1);
  const limit = Math.max(1, Math.min(25, Number.parseInt(url.searchParams.get('limit') || '8', 10) || 8));
  const role = url.searchParams.get('role') ?? '';
  const search = url.searchParams.get('search')?.trim().toLowerCase() ?? '';

  let filtered = db.directoryUsers;
  if (role && role !== 'All') {
    filtered = filtered.filter((u) => u.role === role);
  }
  if (search) {
    filtered = filtered.filter(
      (u) =>
        u.name.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search) ||
        (u.department ?? '').toLowerCase().includes(search)
    );
  }

  const totalCount = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;
  const paginatedUsers = filtered.slice(startIndex, endIndex);

  return NextResponse.json({
    data: paginatedUsers,
    page,
    limit,
    prevId: page > 1 ? page - 1 : null,
    nextId: endIndex < totalCount ? page + 1 : null,
    totalPages,
    totalCount,
  });
}
