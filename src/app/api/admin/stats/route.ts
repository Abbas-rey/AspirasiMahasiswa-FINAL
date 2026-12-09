import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface AdminCountsRow {
  total_users: number;
  total_mahasiswa: number;
  total_akademisi: number;
  total_admin: number;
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
  const countsRows = await prisma.$queryRaw<AdminCountsRow[]>`
    SELECT
      (SELECT COUNT(*)::int FROM "User") AS total_users,
      (SELECT COUNT(*)::int FROM "User" WHERE "role" = 'MAHASISWA') AS total_mahasiswa,
      (SELECT COUNT(*)::int FROM "User" WHERE "role" = 'AKADEMISI') AS total_akademisi,
      (SELECT COUNT(*)::int FROM "User" WHERE "role" = 'ADMIN') AS total_admin,
      (SELECT COUNT(*)::int FROM "Aspiration") AS total_aspirations,
      (SELECT COUNT(*)::int FROM "Aspiration" WHERE "current_status" = 'DITERIMA') AS diterima_count,
      (SELECT COUNT(*)::int FROM "Aspiration" WHERE "current_status" = 'DIALIHKAN') AS dialihkan_count,
      (SELECT COUNT(*)::int FROM "Aspiration" WHERE "current_status" = 'DIPROSES') AS diproses_count,
      (SELECT COUNT(*)::int FROM "Aspiration" WHERE "current_status" = 'DITINDAKLANJUTI') AS ditindaklanjuti_count,
      (SELECT COUNT(*)::int FROM "Aspiration" WHERE "current_status" = 'SELESAI') AS selesai_count,
      (SELECT COUNT(*)::int FROM "Aspiration" WHERE "current_status" = 'DITOLAK') AS ditolak_count,
      (SELECT COUNT(*)::int FROM "Aspiration" WHERE "target_level" = 'JURUSAN') AS jurusan_count,
      (SELECT COUNT(*)::int FROM "Aspiration" WHERE "target_level" = 'FAKULTAS') AS fakultas_count,
      (SELECT COUNT(*)::int FROM "Aspiration" WHERE "target_level" = 'UNIVERSITAS') AS universitas_count
  `;

  const categoryRows = await prisma.$queryRaw<CategoryCountRow[]>`
    SELECT c."id"::int AS id, c."category_name" AS name, COUNT(a."id")::int AS count
    FROM "Category" c
    LEFT JOIN "Aspiration" a ON a."category_id" = c."id"
    GROUP BY c."id", c."category_name"
    ORDER BY c."id" ASC
  `;

  const recentAspirations = await prisma.aspiration.findMany({
    take: 5,
    orderBy: { created_at: 'desc' },
    include: {
      category: true,
      user: {
        select: { name: true, nim_nip: true },
      },
    },
  });

  const c = countsRows[0];

  return {
    users: {
      total: Number(c?.total_users) || 0,
      mahasiswa: Number(c?.total_mahasiswa) || 0,
      akademisi: Number(c?.total_akademisi) || 0,
      admin: Number(c?.total_admin) || 0,
    },
    aspirations: {
      total: Number(c?.total_aspirations) || 0,
      diterima: Number(c?.diterima_count) || 0,
      dialihkan: Number(c?.dialihkan_count) || 0,
      diproses: Number(c?.diproses_count) || 0,
      ditindaklanjuti: Number(c?.ditindaklanjuti_count) || 0,
      selesai: Number(c?.selesai_count) || 0,
      ditolak: Number(c?.ditolak_count) || 0,
    },
    targets: {
      jurusan: Number(c?.jurusan_count) || 0,
      fakultas: Number(c?.fakultas_count) || 0,
      universitas: Number(c?.universitas_count) || 0,
    },
    categories: categoryRows.map((cat) => ({
      id: Number(cat.id),
      name: cat.name,
      count: Number(cat.count) || 0,
    })),
    recent: recentAspirations.map((a) => ({
      ...a,
      user: a.is_anonymous ? { name: 'Mahasiswa (Anonim)', nim_nip: '******' } : a.user,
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
