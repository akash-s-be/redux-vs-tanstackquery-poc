import { NextRequest, NextResponse } from 'next/server';
import { getMockDb } from '@/lib/server/mockDb';

export async function GET() {
  const db = getMockDb();
  return NextResponse.json({
    events: db.activityEvents,
    serverTime: new Date().toISOString(),
  });
}

export async function POST(request: NextRequest) {
  const db = getMockDb();
  try {
    const body = (await request.json()) as { actor?: string; action?: string; target?: string; severity?: 'info' | 'success' | 'warning' };
    const newEvt = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      actor: body.actor ?? 'Live Stream Worker',
      action: body.action ?? 'pushed delta update',
      target: body.target ?? 'RTK Cache',
      severity: body.severity ?? 'info',
      timestamp: new Date().toISOString(),
    };
    db.activityEvents = [newEvt, ...db.activityEvents.slice(0, 14)];
    return NextResponse.json(newEvt, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }
}
