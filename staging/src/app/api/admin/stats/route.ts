import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface UserCountsRow {
  total_users: number;
  total_mahasiswa: number;
  total_akademisi: number;
  total_admin: number;
}

interface AspirationCountsRow {
  total_aspirations: number;
  diterima_count: number;
  dialihkan_count: number;
  diproses_count: number;
  ditindaklanjuti_count: number;
  selesai_count: number;
  ditolak_count: number;
  jurusan_count: number;
  fakultas_count: number;
  universitas_count: number;
}

interface CategoryCountRow {
  id: number;
  name: string;
  count: number;
}

async function queryAdminStatsFromDb() {
  const [userCountsRows, aspirationCountsRows, categoryRows, recentAspirations] = await Promise.all([
    prisma.$queryRaw<UserCountsRow[]>`
      SELECT
        COUNT(*)::int AS total_users,
        COUNT(*) FILTER (WHERE "role" = 'MAHASISWA')::int AS total_mahasiswa,
        COUNT(*) FILTER (WHERE "role" = 'AKADEMISI')::int AS total_akademisi,
        COUNT(*) FILTER (WHERE "role" = 'ADMIN')::int AS total_admin
      FROM "User"
    `,
    prisma.$queryRaw<AspirationCountsRow[]>`
      SELECT
        COUNT(*)::int AS total_aspirations,
        COUNT(*) FILTER (WHERE "current_status" = 'DITERIMA')::int AS diterima_count,
        COUNT(*) FILTER (WHERE "current_status" = 'DIALIHKAN')::int AS dialihkan_count,
        COUNT(*) FILTER (WHERE "current_status" = 'DIPROSES')::int AS diproses_count,
        COUNT(*) FILTER (WHERE "current_status" = 'DITINDAKLANJUTI')::int AS ditindaklanjuti_count,
        COUNT(*) FILTER (WHERE "current_status" = 'SELESAI')::int AS selesai_count,
        COUNT(*) FILTER (WHERE "current_status" = 'DITOLAK')::int AS ditolak_count,
        COUNT(*) FILTER (WHERE "target_level" = 'JURUSAN')::int AS jurusan_count,
        COUNT(*) FILTER (WHERE "target_level" = 'FAKULTAS')::int AS fakultas_count,
        COUNT(*) FILTER (WHERE "target_level" = 'UNIVERSITAS')::int AS universitas_count
      FROM "Aspiration"
    `,
    prisma.$queryRaw<CategoryCountRow[]>`
      SELECT c."id"::int AS id, c."category_name" AS name, COUNT(a."id")::int AS count
      FROM "Category" c
      LEFT JOIN "Aspiration" a ON a."category_id" = c."id"
      GROUP BY c."id", c."category_name"
      ORDER BY c."id" ASC
    `,
    prisma.aspiration.findMany({
      take: 5,
      orderBy: { created_at: 'desc' },
      select: {
        id: true,
        ticket_code: true,
        title: true,
        target_level: true,
        current_status: true,
        is_anonymous: true,
        created_at: true,
        category: {
          select: { id: true, category_name: true },
        },
        user: {
          select: { name: true, nim_nip: true },
        },
      },
    }),
  ]);

  const u = userCountsRows[0];
  const a = aspirationCountsRows[0];

  return {
    users: {
      total: Number(u?.total_users) || 0,
      mahasiswa: Number(u?.total_mahasiswa) || 0,
      akademisi: Number(u?.total_akademisi) || 0,
      admin: Number(u?.total_admin) || 0,
    },
    aspirations: {
      total: Number(a?.total_aspirations) || 0,
      diterima: Number(a?.diterima_count) || 0,
      dialihkan: Number(a?.dialihkan_count) || 0,
      diproses: Number(a?.diproses_count) || 0,
      ditindaklanjuti: Number(a?.ditindaklanjuti_count) || 0,
      selesai: Number(a?.selesai_count) || 0,
      ditolak: Number(a?.ditolak_count) || 0,
    },
    targets: {
      jurusan: Number(a?.jurusan_count) || 0,
      fakultas: Number(a?.fakultas_count) || 0,
      universitas: Number(a?.universitas_count) || 0,
    },
    categories: categoryRows.map((cat) => ({
      id: Number(cat.id),
      name: cat.name,
      count: Number(cat.count) || 0,
    })),
    recent: recentAspirations.map((item) => ({
      ...item,
      user: item.is_anonymous ? { name: 'Mahasiswa (Anonim)', nim_nip: '******' } : item.user,
    })),
  };
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Akses ditolak. Khusus Admin.' }, { status: 403 });
    }

    let stats;
    try {
      stats = await queryAdminStatsFromDb();
    } catch (firstErr) {
      console.warn('First /api/admin/stats DB attempt failed, retrying...', firstErr);
      await new Promise((resolve) => setTimeout(resolve, 400));
      stats = await queryAdminStatsFromDb();
    }

    return NextResponse.json({ stats });
  } catch (error) {
    console.error('Fetch admin stats error:', error);
    return NextResponse.json({ error: 'Gagal memuat statistik admin.' }, { status: 500 });
  }
}
