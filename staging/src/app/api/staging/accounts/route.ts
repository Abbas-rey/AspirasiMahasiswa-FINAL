import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { Role, TargetLevel } from '@prisma/client';

export const dynamic = 'force-dynamic';

const ROLE_ORDER: Record<string, number> = {
  MAHASISWA: 0,
  AKADEMISI: 1,
  ADMIN: 2,
};

interface StagingAccountItem {
  nim_nip: string;
  name: string;
  role: Role;
  scope_level: TargetLevel | null;
}

const ACCOUNTS_CACHE_TTL_MS = 30_000;
let cachedAccounts: StagingAccountItem[] | null = null;
let cachedAt = 0;
let inFlight: Promise<StagingAccountItem[]> | null = null;

/**
 * Staging-only endpoint to list available test accounts for the login dropdown.
 * Never exposes password hashes or emails, and returns 404 outside Staging.
 */
export async function GET() {
  if (process.env.NEXT_PUBLIC_APP_ENV !== 'staging') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const headers = {
    'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=120',
  };

  if (cachedAccounts && Date.now() - cachedAt < ACCOUNTS_CACHE_TTL_MS) {
    return NextResponse.json({ accounts: cachedAccounts }, { status: 200, headers });
  }

  try {
    if (!inFlight) {
      inFlight = prisma.user
        .findMany({
          select: {
            nim_nip: true,
            name: true,
            role: true,
            scope_level: true,
          },
          orderBy: [{ name: 'asc' }],
        })
        .then((users) => {
          users.sort((a, b) => {
            const roleDiff = (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9);
            return roleDiff !== 0 ? roleDiff : a.nim_nip.localeCompare(b.nim_nip);
          });
          return users;
        })
        .finally(() => {
          inFlight = null;
        });
    }

    const accounts = await inFlight;
    cachedAccounts = accounts;
    cachedAt = Date.now();
    return NextResponse.json({ accounts }, { status: 200, headers });
  } catch (error) {
    console.error('[STAGING ACCOUNTS LIST ERROR]', error);
    if (cachedAccounts) {
      return NextResponse.json({ accounts: cachedAccounts }, { status: 200, headers });
    }
    return NextResponse.json({ error: 'Failed to load staging accounts' }, { status: 500 });
  }
}
