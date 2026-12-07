import { NextRequest, NextResponse } from 'next/server';
import { getMockDb } from '@/lib/server/mockDb';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const key = url.searchParams.get('key') || 'default';
  const mode = url.searchParams.get('mode') || 'fail-twice'; // fail-twice | always-fail | succeed
  const reset = url.searchParams.get('reset') === 'true';

  const db = getMockDb();

  if (reset) {
    db.flakyAttempts[key] = 0;
    return NextResponse.json({ reset: true, key, attempt: 0 });
  }

  await delay(650);

  const currentAttempt = (db.flakyAttempts[key] ?? 0) + 1;
  db.flakyAttempts[key] = currentAttempt;

  if (mode === 'always-fail') {
    return NextResponse.json(
      {
        error: `Upstream timeout on attempt #${currentAttempt}`,
        attempt: currentAttempt,
        mode,
      },
      { status: 500 }
    );
  }

  if (mode === 'fail-twice' && currentAttempt % 3 !== 0) {
    return NextResponse.json(
      {
        error: `Transient 500 error on attempt #${currentAttempt} (succeeds on 3rd)`,
        attempt: currentAttempt,
        mode,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    message: 'Success! Upstream service recovered and responded cleanly.',
    attemptsRequired: mode === 'succeed' ? 1 : 3,
    currentAttempt,
    respondedAt: new Date().toISOString(),
  });
}
