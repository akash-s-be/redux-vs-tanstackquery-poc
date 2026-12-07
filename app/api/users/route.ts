import { NextRequest, NextResponse } from 'next/server';
import { getMockDb, resetMockUsers } from '@/lib/server/mockDb';
import { NewUser, UpdateUserPayload, User } from '@/lib/types';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function parseDelay(url: URL, fallback = 600): number {
  const raw = url.searchParams.get('delay');
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.max(0, Math.min(parsed, 5000));
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  await delay(parseDelay(url, 550));

  if (url.searchParams.get('fail') === 'true') {
    return NextResponse.json(
      { error: 'Simulated upstream 503 failure while fetching users' },
      { status: 503 }
    );
  }

  const db = getMockDb();
  const search = url.searchParams.get('search')?.trim().toLowerCase() ?? '';
  const role = url.searchParams.get('role')?.trim() ?? '';

  let result = db.users;
  if (search) {
    result = result.filter(
      (u) =>
        u.name.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search) ||
        (u.department ?? '').toLowerCase().includes(search)
    );
  }
  if (role && role !== 'All') {
    result = result.filter((u) => u.role === role);
  }

  return NextResponse.json(result, {
    headers: {
      'X-Server-Time': new Date().toISOString(),
      'Cache-Control': 'no-store',
    },
  });
}

export async function POST(request: NextRequest) {
  const url = new URL(request.url);
  await delay(parseDelay(url, 650));

  if (url.searchParams.get('fail') === 'true') {
    return NextResponse.json(
      { error: 'Simulated server error (500): Rollback triggered!' },
      { status: 500 }
    );
  }

  try {
    const body = (await request.json()) as NewUser & { reset?: boolean };

    if (body.reset) {
      const users = resetMockUsers();
      return NextResponse.json(users, { status: 200 });
    }

    if (!body.name || !body.email || !body.role) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const db = getMockDb();
    const newUser: User = {
      id: `usr-${Math.random().toString(36).slice(2, 8)}`,
      name: body.name.trim(),
      email: body.email.trim(),
      role: body.role,
      department: body.department ?? 'Engineering',
      status: body.status ?? 'Active',
      bio: `${body.role} added during StateLab live session.`,
      lastActive: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    db.users = [newUser, ...db.users];
    db.activityEvents = [
      {
        id: `evt-${Date.now()}`,
        actor: newUser.name,
        action: 'created user record',
        target: newUser.role,
        severity: 'success',
        timestamp: new Date().toISOString(),
      },
      ...db.activityEvents.slice(0, 14),
    ];

    return NextResponse.json(newUser, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request' }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  const url = new URL(request.url);
  await delay(parseDelay(url, 550));

  if (url.searchParams.get('fail') === 'true') {
    return NextResponse.json(
      { error: 'Simulated server error (500) on PATCH update!' },
      { status: 500 }
    );
  }

  try {
    const body = (await request.json()) as UpdateUserPayload;
    if (!body.id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const db = getMockDb();
    const idx = db.users.findIndex((u) => u.id === body.id);
    if (idx === -1) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const updated: User = {
      ...db.users[idx],
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.email !== undefined ? { email: body.email } : {}),
      ...(body.role !== undefined ? { role: body.role } : {}),
      ...(body.department !== undefined ? { department: body.department } : {}),
      ...(body.status !== undefined ? { status: body.status } : {}),
      lastActive: new Date().toISOString(),
    };

    db.users[idx] = updated;
    return NextResponse.json(updated, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request' }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const url = new URL(request.url);
  await delay(parseDelay(url, 600));

  if (url.searchParams.get('fail') === 'true') {
    return NextResponse.json(
      { error: 'Simulated server error (500) on DELETE!' },
      { status: 500 }
    );
  }

  try {
    const id = url.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Missing user ID' }, { status: 400 });
    }

    const db = getMockDb();
    const initialLength = db.users.length;
    db.users = db.users.filter((user) => user.id !== id);

    if (db.users.length === initialLength) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, id }, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
