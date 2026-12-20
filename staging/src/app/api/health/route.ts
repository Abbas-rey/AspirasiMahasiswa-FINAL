import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/**
 * Smoke-test & health check endpoint for Staging & UAT verification.
 * Checks live database connectivity and basic seed readiness without exposing secrets.
 */
export async function GET() {
  const startedAt = Date.now();

  try {
    const [userCount, categoryCount, aspirationCount] = await Promise.all([
      prisma.user.count(),
      prisma.category.count(),
      prisma.aspiration.count(),
    ]);

    return NextResponse.json(
      {
        status: 'ok',
        environment: process.env.NEXT_PUBLIC_APP_ENV || 'staging',
        database: 'connected',
        latencyMs: Date.now() - startedAt,
        counts: {
          users: userCount,
          categories: categoryCount,
          aspirations: aspirationCount,
        },
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[STAGING HEALTH CHECK ERROR]', error);
    return NextResponse.json(
      {
        status: 'error',
        environment: process.env.NEXT_PUBLIC_APP_ENV || 'staging',
        database: 'disconnected',
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
