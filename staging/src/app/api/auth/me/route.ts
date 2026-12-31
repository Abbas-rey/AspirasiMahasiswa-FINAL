import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { COOKIE_NAME, verifyToken, clearSessionCookie } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const USER_ME_SELECT = {
  id: true,
  nim_nip: true,
  name: true,
  email: true,
  role: true,
  scope_level: true,
  must_change_pwd: true,
  created_at: true,
} as const;

const NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store',
};

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ user: null }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const payload = await verifyToken(token);
  if (!payload) {
    return NextResponse.json({ user: null }, { status: 401, headers: NO_STORE_HEADERS });
  }

  // Single roundtrip when session_id is present: verify active session AND fetch user together
  if (payload.session_id) {
    try {
      const sessionRecord = await prisma.userSession.findUnique({
        where: { token_id: payload.session_id },
        select: {
          id: true,
          user: {
            select: USER_ME_SELECT,
          },
        },
      });

      if (!sessionRecord) {
        const response = NextResponse.json(
          {
            user: null,
            error:
              'Sesi akun Anda di perangkat ini telah dihentikan karena akun masuk dari perangkat ketiga (maksimal 2 perangkat aktif).',
            reason: 'device_limit',
          },
          { status: 401, headers: NO_STORE_HEADERS }
        );
        clearSessionCookie(response);
        return response;
      }

      if (!sessionRecord.user) {
        return NextResponse.json({ user: null }, { status: 404, headers: NO_STORE_HEADERS });
      }

      return NextResponse.json({ user: sessionRecord.user }, { headers: NO_STORE_HEADERS });
    } catch (error) {
      // Fail-open gracefully on transient userSession DB error, falling back to direct user lookup
      console.warn('Check session error (falling back to user lookup):', error);
    }
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    select: USER_ME_SELECT,
  });

  if (!user) {
    return NextResponse.json({ user: null }, { status: 404, headers: NO_STORE_HEADERS });
  }

  return NextResponse.json({ user }, { headers: NO_STORE_HEADERS });
}
