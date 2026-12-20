import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const ROLE_ORDER: Record<string, number> = {
  MAHASISWA: 0,
  AKADEMISI: 1,
  ADMIN: 2,
};

/**
 * Staging-only endpoint to list available test accounts for the login dropdown.
 * Never exposes password hashes or emails, and returns 404 outside Staging.
 */
export async function GET() {
  if (process.env.NEXT_PUBLIC_APP_ENV !== 'staging') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  try {
    const users = await prisma.user.findMany({
      select: {
        nim_nip: true,
        name: true,
        role: true,
        scope_level: true,
      },
      orderBy: [{ name: 'asc' }],
    });

    users.sort((a, b) => {
      const roleDiff = (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9);
      return roleDiff !== 0 ? roleDiff : a.nim_nip.localeCompare(b.nim_nip);
    });

    return NextResponse.json({ accounts: users }, { status: 200 });
  } catch (error) {
    console.error('[STAGING ACCOUNTS LIST ERROR]', error);
    return NextResponse.json({ error: 'Failed to load staging accounts' }, { status: 500 });
  }
}
