import { NextRequest, NextResponse } from 'next/server';
import { TargetLevel } from '@prisma/client';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { sanitizeText } from '@/lib/security';
import { TARGET_LEVEL_LABELS } from '@/lib/constants';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ ticketCode: string }> }
) {
  try {
    const { ticketCode } = await params;
    const cleanTicketCode = sanitizeText(ticketCode).toUpperCase();
    const session = await getSession();

    if (!session || (session.role !== 'AKADEMISI' && session.role !== 'ADMIN')) {
      return NextResponse.json(
        { error: 'Hanya akademisi atau admin yang dapat mengoper/mendisposisikan aspirasi.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const toLevelRaw = body?.to_level;
    const cleanNote = sanitizeText(body?.note).substring(0, 1000);

    const validLevels: TargetLevel[] = ['JURUSAN', 'FAKULTAS', 'UNIVERSITAS'];
    if (!toLevelRaw || !validLevels.includes(toLevelRaw as TargetLevel)) {
      return NextResponse.json(
        { error: 'Unit/ranah tujuan pengoperan tidak valid.' },
        { status: 400 }
      );
    }
    const toLevel = toLevelRaw as TargetLevel;

    if (!cleanNote || cleanNote.length < 3) {
      return NextResponse.json(
        { error: 'Alasan atau catatan pengoperan wajib diisi.' },
        { status: 400 }
      );
    }

    const aspiration = await prisma.aspiration.findUnique({
      where: { ticket_code: cleanTicketCode },
    });

    if (!aspiration) {
      return NextResponse.json({ error: 'Aspirasi tidak ditemukan.' }, { status: 404 });
    }

    // Strict scoping check: Akademisi can only transfer aspirations currently owned by their own scope
    if (session.role === 'AKADEMISI') {
      if (!session.scope_level || session.scope_level !== aspiration.target_level) {
        return NextResponse.json(
          {
            error: `Akses ditolak: Aspirasi ini berada di ranah ${aspiration.target_level}, bukan kewenangan unit ${session.scope_level || '-'} Anda.`,
          },
          { status: 403 }
        );
      }
    }

    // Business rule: completed or rejected aspirations cannot be transferred
    if (aspiration.current_status === 'SELESAI' || aspiration.current_status === 'DITOLAK') {
      return NextResponse.json(
        { error: 'Aspirasi yang sudah berstatus Selesai atau Ditolak tidak dapat dioper lagi.' },
        { status: 400 }
      );
    }

    // Anti-loop check: cannot transfer to the same active scope
    if (toLevel === aspiration.target_level) {
      return NextResponse.json(
        { error: 'Tidak dapat mengoper aspirasi ke ranah/unit yang sama.' },
        { status: 400 }
      );
    }

    const fromLevel = aspiration.target_level;
    const fromLabel = TARGET_LEVEL_LABELS[fromLevel]?.label || fromLevel;
    const toLabel = TARGET_LEVEL_LABELS[toLevel]?.label || toLevel;

    const result = await prisma.$transaction(async (tx) => {
      const updatedCount = await tx.aspiration.updateMany({
        where: {
          id: aspiration.id,
          target_level: fromLevel,
          current_status: { notIn: ['SELESAI', 'DITOLAK'] },
        },
        data: {
          target_level: toLevel,
          current_status: 'DIALIHKAN',
        },
      });

      if (updatedCount.count === 0) {
        return null;
      }

      const updated = await tx.aspiration.findUniqueOrThrow({
        where: { id: aspiration.id },
      });

      const disposition = await tx.dispositionLog.create({
        data: {
          aspiration_id: aspiration.id,
          from_level: fromLevel,
          to_level: toLevel,
          note: cleanNote,
          transferred_by: session.id,
          transferred_by_name: session.name,
        },
      });

      await tx.statusLog.create({
        data: {
          aspiration_id: aspiration.id,
          status: 'DIALIHKAN',
          note: `Dialihkan dari ${fromLabel} ke ${toLabel}: ${cleanNote}`,
          updated_by_name: session.name,
        },
      });

      return { updated, disposition };
    });

    if (!result) {
      return NextResponse.json(
        { error: 'Aspirasi sudah berubah status atau sudah dialihkan oleh peninjau lain.' },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Aspirasi ${aspiration.ticket_code} berhasil dialihkan ke ${toLabel}.`,
      aspiration: result.updated,
      disposition: result.disposition,
    });
  } catch (error) {
    console.error('Transfer aspiration error:', error);
    return NextResponse.json(
      { error: 'Gagal memproses pengoperan aspirasi.' },
      { status: 500 }
    );
  }
}
