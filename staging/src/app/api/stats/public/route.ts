import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface RawStatsRow {
  total_aspirations: number;
  total_users: number;
  responded: number;
  resolved: number;
  avg_first_response_hours: number | null;
}

interface PublicStatsPayload {
  totalAspirations: number;
  totalUsers: number;
  respondedPercent: number;
  resolvedPercent: number;
  avgFirstResponseHours: number | null;
}

const STATS_CACHE_TTL_MS = 60_000;
let cachedData: PublicStatsPayload | null = null;
let cachedAt = 0;
let inFlight: Promise<PublicStatsPayload> | null = null;

async function queryStatsFromDb(): Promise<PublicStatsPayload> {
  const rows = await prisma.$queryRaw<RawStatsRow[]>`
    SELECT
      (SELECT COUNT(*)::int FROM "Aspiration") AS total_aspirations,
      (SELECT COUNT(*)::int FROM "User") AS total_users,
      (SELECT COUNT(DISTINCT "aspiration_id")::int FROM "Response") AS responded,
      (SELECT COUNT(*)::int FROM "Aspiration" WHERE "current_status" = 'SELESAI') AS resolved,
      (
        SELECT ROUND(AVG(EXTRACT(EPOCH FROM (first_resp.first_responded_at - a."created_at")) / 3600.0)::numeric, 1)::float8
        FROM "Aspiration" a
        INNER JOIN (
          SELECT "aspiration_id", MIN("responded_at") AS first_responded_at
          FROM "Response"
          GROUP BY "aspiration_id"
        ) first_resp ON first_resp."aspiration_id" = a."id"
        WHERE first_resp.first_responded_at >= a."created_at"
      ) AS avg_first_response_hours
  `;

  const row = rows[0] ?? {
    total_aspirations: 0,
    total_users: 0,
    responded: 0,
    resolved: 0,
    avg_first_response_hours: null,
  };

  const totalAspirations = Number(row.total_aspirations) || 0;
  const totalUsers = Number(row.total_users) || 0;
  const responded = Number(row.responded) || 0;
  const resolved = Number(row.resolved) || 0;
  const avgFirstResponseHours =
    row.avg_first_response_hours !== null && row.avg_first_response_hours !== undefined
      ? Number(row.avg_first_response_hours)
      : null;

  return {
    totalAspirations,
    totalUsers,
    respondedPercent:
      totalAspirations > 0 ? Math.round((responded / totalAspirations) * 1000) / 10 : 0,
    resolvedPercent:
      totalAspirations > 0 ? Math.round((resolved / totalAspirations) * 1000) / 10 : 0,
    avgFirstResponseHours,
  };
}

async function fetchStatsWithRetry(): Promise<PublicStatsPayload> {
  try {
    return await queryStatsFromDb();
  } catch (firstErr) {
    console.warn('First /api/stats/public DB attempt failed, retrying...', firstErr);
    await new Promise((resolve) => setTimeout(resolve, 400));
    return await queryStatsFromDb();
  }
}

export async function GET() {
  const now = Date.now();
  const headers = {
    'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
  };

  if (cachedData && now - cachedAt < STATS_CACHE_TTL_MS) {
    return NextResponse.json(cachedData, { headers });
  }

  try {
    if (!inFlight) {
      inFlight = fetchStatsWithRetry().finally(() => {
        inFlight = null;
      });
    }
    const payload = await inFlight;
    cachedData = payload;
    cachedAt = Date.now();
    return NextResponse.json(payload, { headers });
  } catch (error) {
    console.error('Fetch public stats error:', error);
    if (cachedData) {
      return NextResponse.json(cachedData, { headers });
    }
    return NextResponse.json(
      { error: 'Statistik publik sementara tidak tersedia.' },
      { status: 503 }
    );
  }
}
