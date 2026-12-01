import { NextRequest, NextResponse } from 'next/server';
import { getSession, signToken, setSessionCookie, TokenPayload } from '@/lib/auth';
import { isSessionActive } from '@/lib/session';
import prisma from '@/lib/prisma';
import { sanitizeText } from '@/lib/security';
import { validateAndStoreFiles, deleteStoredFile } from '@/lib/storage';

const FORBIDDEN_AUTHORITATIVE_FIELDS = ['role', 'scope_level', 'nim_nip', 'id', 'must_change_pwd', 'password_hash'];

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Tidak terautentikasi.' }, { status: 401 });
    }

    if (session.session_id) {
      const active = await isSessionActive(session.session_id);
      if (!active) {
        return NextResponse.json({ error: 'Sesi telah berakhir.' }, { status: 401 });
      }
    }

    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        nim_nip: true,
        name: true,
        email: true,
        avatar_url: true,
        role: true,
        scope_level: true,
        must_change_pwd: true,
        created_at: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'Pengguna tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error('Fetch profile error:', error);
    return NextResponse.json({ error: 'Gagal memuat data profil.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Tidak terautentikasi.' }, { status: 401 });
    }

    if (session.session_id) {
      const active = await isSessionActive(session.session_id);
      if (!active) {
        return NextResponse.json({ error: 'Sesi telah berakhir.' }, { status: 401 });
      }
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        nim_nip: true,
        name: true,
        email: true,
        avatar_url: true,
        role: true,
        scope_level: true,
        must_change_pwd: true,
      },
    });

    if (!existingUser) {
      return NextResponse.json({ error: 'Pengguna tidak ditemukan.' }, { status: 404 });
    }

    const contentType = request.headers.get('content-type') || '';
    let nextName: string | undefined;
    let nextAvatarUrl: string | null | undefined;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();

      // Anti mass-assignment: reject any attempt to send restricted fields
      for (const key of FORBIDDEN_AUTHORITATIVE_FIELDS) {
        if (formData.has(key)) {
          return NextResponse.json(
            { error: `Field "${key}" bersifat otoritatif dan hanya dapat diubah oleh Admin.` },
            { status: 403 }
          );
        }
      }

      const rawName = formData.get('name');
      if (typeof rawName === 'string') {
        nextName = sanitizeText(rawName);
      }

      const removeAvatar = formData.get('remove_avatar') === 'true';
      const avatarFile = formData.get('avatar');

      if (removeAvatar) {
        nextAvatarUrl = null;
      } else if (avatarFile instanceof File && avatarFile.size > 0) {
        // Restrict avatar to images <= 2 MiB
        if (avatarFile.size > 2 * 1024 * 1024) {
          return NextResponse.json(
            { error: 'Ukuran foto profil maksimal 2 MB.' },
            { status: 400 }
          );
        }
        const stored = await validateAndStoreFiles([avatarFile], 'avatars', 0);
        if (stored.error) {
          return NextResponse.json({ error: stored.error }, { status: 400 });
        }
        const saved = stored.uploaded[0];
        if (!saved || !saved.type.startsWith('image/')) {
          return NextResponse.json(
            { error: 'Foto profil harus berupa gambar JPG, PNG, atau WEBP.' },
            { status: 400 }
          );
        }
        nextAvatarUrl = saved.path;
      }
    } else {
      const body = await request.json();

      // Anti mass-assignment: strictly forbid authoritative fields
      for (const key of FORBIDDEN_AUTHORITATIVE_FIELDS) {
        if (key in body) {
          return NextResponse.json(
            { error: `Field "${key}" bersifat otoritatif dan hanya dapat diubah oleh Admin.` },
            { status: 403 }
          );
        }
      }

      if (typeof body?.name === 'string') {
        nextName = sanitizeText(body.name);
      }
      if (body?.remove_avatar === true) {
        nextAvatarUrl = null;
      }
    }

    if (nextName !== undefined) {
      if (nextName.length < 2 || nextName.length > 100) {
        return NextResponse.json(
          { error: 'Nama lengkap harus antara 2 hingga 100 karakter.' },
          { status: 400 }
        );
      }
    }

    // Strict whitelist: only name and avatar_url can ever be mutated here
    const updatedUser = await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        ...(nextName !== undefined && { name: nextName }),
        ...(nextAvatarUrl !== undefined && { avatar_url: nextAvatarUrl }),
      },
      select: {
        id: true,
        nim_nip: true,
        name: true,
        email: true,
        avatar_url: true,
        role: true,
        scope_level: true,
        must_change_pwd: true,
        created_at: true,
      },
    });

    // Clean up old avatar file if replaced or removed
    if (nextAvatarUrl !== undefined && existingUser.avatar_url && existingUser.avatar_url !== nextAvatarUrl) {
      await deleteStoredFile(existingUser.avatar_url);
    }

    // Refresh session cookie so Navbar displays updated name immediately
    const payload: TokenPayload = {
      id: updatedUser.id,
      nim_nip: updatedUser.nim_nip,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      scope_level: updatedUser.scope_level,
      must_change_pwd: updatedUser.must_change_pwd,
      ...(session.session_id && { session_id: session.session_id }),
    };
    const refreshedToken = await signToken(payload, '7d');

    const response = NextResponse.json({
      success: true,
      message: 'Profil akun berhasil diperbarui.',
      user: updatedUser,
    });
    setSessionCookie(response, refreshedToken);
    return response;
  } catch (error) {
    console.error('Update profile error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui profil.' }, { status: 500 });
  }
}
