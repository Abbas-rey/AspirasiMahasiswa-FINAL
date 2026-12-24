import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { AspirationStatus } from '@prisma/client';
import { sanitizeText } from '@/lib/security';
import {
  canMahasiswaDeleteAspiration,
  INITIAL_SYSTEM_STATUS_ACTOR,
} from '@/lib/utils';
import {
  validateAndStoreFiles,
  deleteStoredFile,
  normalizeExternalUrl,
  StoredAttachmentResult,
} from '@/lib/storage';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ ticketCode: string }> }
) {
  try {
    const { ticketCode } = await params;
    const cleanTicketCode = sanitizeText(ticketCode).toUpperCase();
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Tidak terautentikasi.' }, { status: 401 });
    }

    const aspiration = await prisma.aspiration.findUnique({
      where: { ticket_code: cleanTicketCode },
      include: {
        category: true,
        user: {
          select: {
            id: true,
            name: true,
            nim_nip: true,
            email: true,
          },
        },
        attachments: {
          orderBy: { uploaded_at: 'asc' },
        },
        dispositions: {
          orderBy: { created_at: 'asc' },
        },
        status_logs: {
          orderBy: { changed_at: 'asc' },
        },
        responses: {
          include: {
            responder: {
              select: {
                id: true,
                name: true,
                nim_nip: true,
                role: true,
                scope_level: true,
              },
            },
          },
          orderBy: { responded_at: 'asc' },
        },
      },
    });

    if (!aspiration) {
      return NextResponse.json({ error: 'Aspirasi dengan kode tersebut tidak ditemukan.' }, { status: 404 });
    }

    // Role check: Mahasiswa can strictly only view their own aspirations (IDOR Prevention)
    if (session.role === 'MAHASISWA' && aspiration.user_id !== session.id) {
      return NextResponse.json(
        { error: 'Anda tidak memiliki hak akses untuk melihat aspirasi ini.' },
        { status: 403 }
      );
    }

    // Role check: Akademisi strict RBAC scoping enforcement
    let isReadOnlyTransferred = false;
    if (session.role === 'AKADEMISI') {
      if (!session.scope_level) {
        return NextResponse.json(
          { error: 'Akses ditolak: Akun akademisi tidak memiliki ranah kewenangan.' },
          { status: 403 }
        );
      }

      if (aspiration.target_level !== session.scope_level) {
        const wasTransferredByThisScope = aspiration.dispositions.some(
          (d) => d.from_level === session.scope_level
        );

        if (!wasTransferredByThisScope) {
          return NextResponse.json(
            {
              error: `Akses ditolak: Aspirasi ini ditujukan untuk ranah ${aspiration.target_level}, di luar kewenangan unit ${session.scope_level} Anda.`,
            },
            { status: 403 }
          );
        }

        isReadOnlyTransferred = true;
      }
    }

    // Strict Privacy: censor user info if anonymous for AKADEMISI
    if (aspiration.is_anonymous && session.role === 'AKADEMISI') {
      return NextResponse.json({
        aspiration: {
          ...aspiration,
          is_read_only_transferred: isReadOnlyTransferred,
          user: {
            id: 'ANONYMOUS',
            name: 'Mahasiswa (Anonim)',
            nim_nip: '******',
            email: null,
          },
        },
      });
    }

    return NextResponse.json({
      aspiration: {
        ...aspiration,
        is_read_only_transferred: isReadOnlyTransferred,
      },
    });
  } catch (error) {
    console.error('Fetch aspiration detail error:', error);
    return NextResponse.json({ error: 'Gagal memuat detail aspirasi.' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ ticketCode: string }> }
) {
  try {
    const { ticketCode } = await params;
    const cleanTicketCode = sanitizeText(ticketCode).toUpperCase();
    const session = await getSession();

    if (!session || (session.role !== 'AKADEMISI' && session.role !== 'ADMIN')) {
      return NextResponse.json(
        { error: 'Hanya akademisi atau admin yang dapat menindaklanjuti aspirasi.' },
        { status: 403 }
      );
    }

    const aspiration = await prisma.aspiration.findUnique({
      where: { ticket_code: cleanTicketCode },
      include: {
        attachments: true,
      },
    });

    if (!aspiration) {
      return NextResponse.json({ error: 'Aspirasi tidak ditemukan.' }, { status: 404 });
    }

    // Strict scope-based RBAC verification for AKADEMISI
    if (session.role === 'AKADEMISI') {
      if (!session.scope_level || session.scope_level !== aspiration.target_level) {
        return NextResponse.json(
          {
            error: `Akses ditolak: Kewenangan akun Anda adalah unit ${session.scope_level || '-'}, sedangkan aspirasi ini saat ini berada di unit ${aspiration.target_level}.`,
          },
          { status: 403 }
        );
      }
    }

    const contentType = request.headers.get('content-type') || '';
    let status: AspirationStatus | undefined;
    let note: string | undefined;
    let response_text: string | undefined;
    let resolutionDriveLinkInput: string | undefined;
    let uploadedResolutionFiles: StoredAttachmentResult[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const rawStatus = formData.get('status') as string | null;
      if (rawStatus) status = rawStatus as AspirationStatus;
      note = (formData.get('note') as string | null) || undefined;
      response_text = (formData.get('response_text') as string | null) || undefined;
      const rawResDrive = formData.get('resolution_drive_link') as string | null;
      if (rawResDrive !== null) resolutionDriveLinkInput = rawResDrive;

      const rawFiles = [
        ...formData.getAll('files'),
        ...formData.getAll('resolution_files'),
      ].filter((item): item is File => item instanceof File && item.size > 0);

      if (rawFiles.length > 0) {
        const existingResolutionCount = aspiration.attachments.filter(
          (a) => a.kind === 'RESOLUTION'
        ).length;
        const storeResult = await validateAndStoreFiles(
          rawFiles,
          'resolutions',
          existingResolutionCount
        );
        if (storeResult.error) {
          return NextResponse.json({ error: storeResult.error }, { status: 400 });
        }
        uploadedResolutionFiles = storeResult.uploaded;
      }
    } else {
      const body = await request.json();
      status = body.status;
      note = body.note;
      response_text = body.response_text;
      if (body.resolution_drive_link !== undefined) {
        resolutionDriveLinkInput = body.resolution_drive_link;
      }
    }

    const validStatuses: AspirationStatus[] = [
      'DITERIMA',
      'DIALIHKAN',
      'DIPROSES',
      'DITINDAKLANJUTI',
      'SELESAI',
      'DITOLAK',
    ];
    if (status && !validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Status tidak valid.' }, { status: 400 });
    }

    const updatedStatus = status || aspiration.current_status;
    const cleanNote = note ? sanitizeText(note).substring(0, 1000) : '';
    const cleanResponseText = response_text ? sanitizeText(response_text).substring(0, 2000) : '';

    // Business rule: DITOLAK requires an explicit rejection reason
    if (updatedStatus === 'DITOLAK' && !cleanResponseText && !cleanNote) {
      return NextResponse.json(
        { error: 'Alasan penolakan wajib diisi ketika mengubah status menjadi Ditolak.' },
        { status: 400 }
      );
    }

    let nextResolutionDriveLink: string | undefined = undefined;
    if (resolutionDriveLinkInput !== undefined) {
      const normalized = normalizeExternalUrl(sanitizeText(resolutionDriveLinkInput));
      if (normalized.error) {
        return NextResponse.json({ error: normalized.error }, { status: 400 });
      }
      nextResolutionDriveLink = normalized.url || undefined;
    }

    const logNote =
      cleanNote ||
      cleanResponseText ||
      `Status diperbarui menjadi ${updatedStatus} oleh ${session.name}`;

    const updatedAspiration = await prisma.$transaction(async (tx) => {
      const updated = await tx.aspiration.update({
        where: { id: aspiration.id },
        data: {
          current_status: updatedStatus,
          ...(resolutionDriveLinkInput !== undefined && {
            resolution_drive_link: nextResolutionDriveLink ?? null,
          }),
        },
      });

      await tx.statusLog.create({
        data: {
          aspiration_id: aspiration.id,
          status: updatedStatus,
          note: logNote,
          updated_by_name: session.name,
        },
      });

      if (cleanResponseText.length > 0) {
        await tx.response.create({
          data: {
            aspiration_id: aspiration.id,
            responder_id: session.id,
            responder_name: session.name,
            response_text: cleanResponseText,
          },
        });
      }

      if (uploadedResolutionFiles.length > 0) {
        await tx.attachment.createMany({
          data: uploadedResolutionFiles.map((f) => ({
            aspiration_id: aspiration.id,
            kind: 'RESOLUTION',
            uploaded_by_id: session.id,
            file_name: f.name,
            file_path: f.path,
            file_type: f.type,
            file_size: f.size,
          })),
        });
      }

      return updated;
    });

    return NextResponse.json({
      success: true,
      message: 'Status, tanggapan resmi, dan bukti penyelesaian berhasil diperbarui.',
      aspiration: updatedAspiration,
    });
  } catch (error) {
    console.error('Update aspiration error:', error);
    return NextResponse.json(
      { error: 'Gagal memperbarui status aspirasi.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ ticketCode: string }> }
) {
  try {
    const { ticketCode } = await params;
    const cleanTicketCode = sanitizeText(ticketCode).toUpperCase();
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Tidak terautentikasi.' }, { status: 401 });
    }

    const aspiration = await prisma.aspiration.findUnique({
      where: { ticket_code: cleanTicketCode },
      include: {
        attachments: true,
        responses: { select: { id: true } },
        dispositions: { select: { id: true } },
        status_logs: { select: { status: true, updated_by_name: true } },
      },
    });

    if (!aspiration) {
      return NextResponse.json(
        { error: 'Aspirasi tidak ditemukan.' },
        { status: 404 }
      );
    }

    if (session.role === 'MAHASISWA' && aspiration.user_id !== session.id) {
      return NextResponse.json(
        { error: 'Akses ditolak: Anda hanya dapat menghapus aspirasi milik Anda sendiri.' },
        { status: 403 }
      );
    }

    if (session.role !== 'MAHASISWA' && session.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Hanya mahasiswa pemilik aspirasi atau admin yang dapat menghapus aspirasi.' },
        { status: 403 }
      );
    }

    if (session.role === 'MAHASISWA') {
      if (!canMahasiswaDeleteAspiration(aspiration)) {
        return NextResponse.json(
          {
            error:
              'Aspirasi tidak dapat dihapus karena sedang atau sudah diproses oleh pihak akademisi.',
          },
          { status: 409 }
        );
      }

      // Atomic conditional delete in DB first to prevent TOCTOU race condition with Akademisi updates
      const deleted = await prisma.aspiration.deleteMany({
        where: {
          id: aspiration.id,
          user_id: session.id,
          current_status: 'DITERIMA',
          OR: [{ resolution_drive_link: null }, { resolution_drive_link: '' }],
          responses: { none: {} },
          dispositions: { none: {} },
          attachments: { none: { kind: 'RESOLUTION' } },
          status_logs: {
            none: {
              OR: [
                { status: { not: 'DITERIMA' } },
                { updated_by_name: { not: INITIAL_SYSTEM_STATUS_ACTOR } },
              ],
            },
          },
        },
      });

      if (deleted.count === 0) {
        return NextResponse.json(
          {
            error:
              'Aspirasi tidak dapat dihapus karena sedang atau sudah diproses oleh pihak akademisi.',
          },
          { status: 409 }
        );
      }
    } else {
      await prisma.aspiration.delete({
        where: { id: aspiration.id },
      });
    }

    // Delete stored attachment files only after the database record is deleted
    if (aspiration.attachments && aspiration.attachments.length > 0) {
      for (const att of aspiration.attachments) {
        await deleteStoredFile(att.file_path);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Aspirasi berhasil dihapus.',
    });
  } catch (error) {
    console.error('Delete aspiration error:', error);
    return NextResponse.json(
      { error: 'Gagal menghapus aspirasi.' },
      { status: 500 }
    );
  }
}
