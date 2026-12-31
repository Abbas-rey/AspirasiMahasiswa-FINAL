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
    WITH first_resp AS (
      SELECT "aspiration_id", MIN("responded_at") AS first_responded_at
      FROM "Response"
      GROUP BY "aspiration_id"
    ),
    asp_agg AS (
      SELECT
        COUNT(*)::int AS total_aspirations,
        COUNT(*) FILTER (WHERE a."current_status" = 'SELESAI')::int AS resolved,
        COUNT(fr."aspiration_id")::int AS responded,
        ROUND(
          AVG(EXTRACT(EPOCH FROM (fr.first_responded_at - a."created_at")) / 3600.0)
          FILTER (WHERE fr.first_responded_at >= a."created_at")::numeric,
          1
        )::float8 AS avg_first_response_hours
      FROM "Aspiration" a
      LEFT JOIN first_resp fr ON fr."aspiration_id" = a."id"
    )
    SELECT
      asp_agg.total_aspirations,
      (SELECT COUNT(*)::int FROM "User") AS total_users,
      asp_agg.responded,
      asp_agg.resolved,
      asp_agg.avg_first_response_hours
    FROM asp_agg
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
