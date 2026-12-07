import { NextResponse } from 'next/server';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function GET() {
  await delay(1200);

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    metrics: {
      revenue: '$148,920.50',
      activeUsers: '+4,812',
      conversionRate: '4.6%',
      avgLatency: '42ms',
    },
    recentTransactions: [
      { id: 'txn_901', customer: 'Acme Cloud Corp', amount: '$1,240.00', status: 'completed', date: '2026-12-06' },
      { id: 'txn_902', customer: 'Northwind Labs', amount: '$349.50', status: 'pending', date: '2026-12-06' },
      { id: 'txn_903', customer: 'Vanguard Systems', amount: '$2,899.99', status: 'completed', date: '2026-12-05' },
      { id: 'txn_904', customer: 'Helios Bio', amount: '$112.00', status: 'failed', date: '2026-12-04' },
    ],
  });
}
