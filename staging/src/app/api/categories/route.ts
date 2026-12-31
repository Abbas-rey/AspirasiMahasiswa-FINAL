import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const CATEGORIES_CACHE_TTL_MS = 300_000;
let cachedCategories: Array<{ id: number; category_name: string; description: string | null }> | null = null;
let cachedAt = 0;
let inFlight: Promise<Array<{ id: number; category_name: string; description: string | null }>> | null = null;

export async function GET() {
  const headers = {
    'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
  };

  if (cachedCategories && Date.now() - cachedAt < CATEGORIES_CACHE_TTL_MS) {
    return NextResponse.json({ categories: cachedCategories }, { headers });
  }

  try {
    if (!inFlight) {
      inFlight = prisma.category
        .findMany({
          orderBy: { id: 'asc' },
        })
        .finally(() => {
          inFlight = null;
        });
    }

    const categories = await inFlight;
    cachedCategories = categories;
    cachedAt = Date.now();
    return NextResponse.json({ categories }, { headers });
  } catch (error) {
    console.error('Fetch categories error:', error);
    if (cachedCategories) {
      return NextResponse.json({ categories: cachedCategories }, { headers });
    }
    return NextResponse.json({ error: 'Gagal memuat kategori.' }, { status: 500 });
  }
}
