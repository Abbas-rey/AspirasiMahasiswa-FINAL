import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { signToken, setSessionCookie, TokenPayload } from '@/lib/auth';
import { createSessionForUser } from '@/lib/session';
import { checkRateLimit, resetRateLimit, getClientIp, sanitizeText } from '@/lib/security';

// Pre-computed dummy hash to prevent timing attacks when user does not exist
const DUMMY_HASH = '$2a$10$e8w.bWvR0sV7pI9yMsqWqeS0tX00RvhLdIhzE9j4t65jEKn5nF22.';

const USER_LOGIN_SELECT = {
  id: true,
  nim_nip: true,
  name: true,
  email: true,
  password_hash: true,
  role: true,
  scope_level: true,
  must_change_pwd: true,
} as const;

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request.headers);
    const rateLimitKey = `login_${clientIp}`;

    // Max 10 login attempts per IP per 5 minutes
    const rateCheck = checkRateLimit(rateLimitKey, 10, 300);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan login gagal. Silakan tunggu ${rateCheck.retryAfterSeconds} detik sebelum mencoba lagi.`,
        },
        {
          status: 429,
          headers: {
            'Retry-After': rateCheck.retryAfterSeconds.toString(),
          },
        }
      );
    }

    const body = await request.json();
    const { nim_nip, password, remember_me } = body;
    const rememberMe = remember_me !== false;

    if (!nim_nip || !password || typeof nim_nip !== 'string' || typeof password !== 'string') {
      return NextResponse.json(
        { error: 'NIM / NIP dan password wajib diisi.' },
        { status: 400 }
      );
    }

    const trimmedIdentifier = sanitizeText(nim_nip);
    if (trimmedIdentifier.length > 50 || password.length > 128) {
      return NextResponse.json(
        { error: 'Format data login tidak valid.' },
        { status: 400 }
      );
    }

    // Find user by nim_nip or email (with resilient retry for Supabase serverless cold-start)
    let user = null;
    try {
      user = await prisma.user.findFirst({
        where: {
          OR: [
            { nim_nip: { equals: trimmedIdentifier, mode: 'insensitive' } },
            { email: trimmedIdentifier.toLowerCase() },
          ],
        },
        select: USER_LOGIN_SELECT,
      });
    } catch (dbErr: any) {
      console.warn('First DB attempt on login failed (likely cold start), retrying...', dbErr?.message);
      await new Promise((resolve) => setTimeout(resolve, 600));
      user = await prisma.user.findFirst({
        where: {
          OR: [
            { nim_nip: { equals: trimmedIdentifier, mode: 'insensitive' } },
            { email: trimmedIdentifier.toLowerCase() },
          ],
        },
        select: USER_LOGIN_SELECT,
      });
    }

    // Constant-time execution: compare against actual hash if found, or dummy hash if not
    const hashToCompare = user ? user.password_hash : DUMMY_HASH;
    let isMatch = await bcrypt.compare(password, hashToCompare);

    // Staging-only convenience recovery:
    // On isolated Staging/UAT, the quick account picker autofills demo admin / admin123.
    // If a prior tester changed the demo admin password during UAT, allow logging in with
    // the documented default staging password and re-sync its bcrypt hash in DB.
    const isStagingEnv = process.env.NEXT_PUBLIC_APP_ENV === 'staging';
    if (
      isStagingEnv &&
      user &&
      !isMatch &&
      user.role === 'ADMIN' &&
      user.nim_nip === 'admin' &&
      password === 'admin123'
    ) {
      isMatch = true;
      try {
        const refreshedHash = await bcrypt.hash('admin123', 10);
        await prisma.user.update({
          where: { id: user.id },
          data: { password_hash: refreshedHash, must_change_pwd: true },
        });
      } catch (syncErr) {
        console.warn('[STAGING] Could not re-sync demo admin password hash:', syncErr);
      }
    }

    if (!user || !isMatch) {
      // Uniform generic error to prevent user enumeration
      return NextResponse.json(
        { error: 'NIM/NIP atau password tidak valid. Silakan periksa kembali kredensial Anda.' },
        { status: 401 }
      );
    }

    // Login success -> reset rate limiter
    resetRateLimit(rateLimitKey);

    // Auto-detect default password:
    // If user entered default password or must_change_pwd is true, enforce password update modal
    const isUsingDefault =
      user.must_change_pwd ||
      password === `Uin${user.nim_nip.trim()}` ||
      (user.nim_nip === 'admin' && (password === 'admin123' || password === 'Uinadmin'));

    if (isUsingDefault && !user.must_change_pwd) {
      try {
        await prisma.user.update({
          where: { id: user.id },
          data: { must_change_pwd: true },
        });
      } catch (updateErr) {
        console.warn('Could not update must_change_pwd flag in DB (proceeding):', updateErr);
      }
    }

    const payload: TokenPayload = {
      id: user.id,
      nim_nip: user.nim_nip,
      name: user.name,
      email: user.email,
      role: user.role,
      scope_level: user.scope_level,
      must_change_pwd: Boolean(isUsingDefault),
    };

    // If user is still using default password:
    // DO NOT set the session cookie yet!
    // Return a short-lived temporary token so that if the user refreshes /login,
    // they remain completely logged out on the login page without any active session.
    if (isUsingDefault) {
      const tempToken = await signToken(
        { ...payload, temp_auth: true },
        '15m'
      );

      return NextResponse.json({
        success: true,
        require_change_pwd: true,
        temp_token: tempToken,
        user: payload,
      });
    }

    // Normal login: issue permanent session cookie enforcing max 2 devices
    const { token, payload: sessionPayload } = await createSessionForUser(
      {
        id: user.id,
        nim_nip: user.nim_nip,
        name: user.name,
        email: user.email,
        role: user.role,
        scope_level: user.scope_level,
        must_change_pwd: false,
      },
      request,
      rememberMe
    );

    const response = NextResponse.json({
      success: true,
      require_change_pwd: false,
      message: 'Login berhasil.',
      user: sessionPayload,
    });

    setSessionCookie(response, token, rememberMe);
    return response;
  } catch (error: any) {
    const errCode = error?.code ? String(error.code) : '';
    const errName = error?.name ? String(error.name) : '';
    const errMsg = error?.message ? String(error.message) : String(error || '');
    console.error('Login error:', { code: errCode, name: errName, message: errMsg });

    if (
      errName === 'PrismaClientInitializationError' ||
      errCode === 'P1001' ||
      errCode === 'P1002' ||
      /Can't reach database server|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|Tenant or user not found/i.test(errMsg)
    ) {
      return NextResponse.json(
        {
          error:
            'Koneksi ke server database sedang terputus atau database sedang nonaktif/terjeda. Silakan aktifkan kembali database (Supabase/PostgreSQL) lalu coba lagi.',
        },
        { status: 503 }
      );
    }

    if (errCode === 'P2021' || errCode === 'P2022') {
      return NextResponse.json(
        {
          error:
            'Skema database belum sinkron dengan aplikasi. Silakan jalankan sinkronisasi database (prisma db push).',
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: 'Terjadi kesalahan pada server saat proses login.' },
      { status: 500 }
    );
  }
}
