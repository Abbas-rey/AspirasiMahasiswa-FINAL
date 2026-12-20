import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { deleteStoredFile } from '@/lib/storage';

const MAX_BULK_DELETE = 500;

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Akses ditolak. Khusus Admin.' }, { status: 403 });
    }

    const body = await request.json();
    const rawIds: unknown = body?.ids;

    if (!Array.isArray(rawIds) || rawIds.length === 0) {
      return NextResponse.json(
        { error: 'Pilih minimal satu pengguna yang ingin dihapus.' },
        { status: 400 }
      );
    }

    if (rawIds.length > MAX_BULK_DELETE) {
      return NextResponse.json(
        { error: `Maksimal ${MAX_BULK_DELETE} pengguna dapat dihapus sekaligus.` },
        { status: 400 }
      );
    }

    const uniqueIds = Array.from(
      new Set(rawIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0))
    );

    if (uniqueIds.length === 0) {
      return NextResponse.json({ error: 'Daftar ID pengguna tidak valid.' }, { status: 400 });
    }

    // Strict security check: prevent Admin from deleting their own active account
    if (uniqueIds.includes(session.id)) {
      return NextResponse.json(
        { error: 'Keamanan: Anda tidak dapat menghapus akun admin Anda sendiri yang sedang login.' },
        { status: 400 }
      );
    }

    const targetIds = uniqueIds.filter((id) => id !== session.id);

    // Collect stored attachments belonging to aspirations of users being deleted so storage stays clean
    const attachmentsToDelete = await prisma.attachment.findMany({
      where: {
        aspiration: {
          user_id: { in: targetIds },
        },
      },
      select: { file_path: true },
    });

    const deleted = await prisma.user.deleteMany({
      where: {
        id: {
          in: targetIds,
          not: session.id,
        },
      },
    });

    for (const att of attachmentsToDelete) {
      await deleteStoredFile(att.file_path);
    }

    return NextResponse.json({
      success: true,
      deletedCount: deleted.count,
      message: `${deleted.count} pengguna berhasil dihapus.`,
    });
  } catch (error) {
    console.error('Bulk delete users error:', error);
    return NextResponse.json(
      { error: 'Gagal menghapus pengguna terpilih.' },
      { status: 500 }
    );
  }
}
