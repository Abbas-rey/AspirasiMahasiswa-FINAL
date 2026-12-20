import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getDefaultPassword } from '@/lib/utils';
import { Role, TargetLevel } from '@prisma/client';
import { sanitizeText } from '@/lib/security';
import { parseAndValidateUsersCsv } from '@/lib/csv-import';

const MAX_BULK_LIMIT = 500;

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Akses ditolak. Khusus Admin.' }, { status: 403 });
    }

    const body = await request.json();
    let records: Array<{
      nim_nip: string;
      name: string;
      role: Role;
      scope_level?: TargetLevel | null;
      email?: string | null;
    }> = [];
    let skippedFromParse = 0;
    const parseRowErrors: string[] = [];

    if (body.users && Array.isArray(body.users)) {
      records = body.users;
    } else if (body.csv_content && typeof body.csv_content === 'string') {
      // RFC 4180 CSV parser (handles quoted fields with commas & UTF-8 BOM)
      const parsed = await parseAndValidateUsersCsv(body.csv_content);
      if (parsed.headerError) {
        return NextResponse.json({ error: parsed.headerError }, { status: 400 });
      }

      for (const row of parsed.rows) {
        if (row.valid) {
          records.push({
            nim_nip: row.nim_nip,
            name: row.name,
            role: row.role,
            scope_level: row.scope_level,
            email: row.email,
          });
        } else {
          skippedFromParse++;
          parseRowErrors.push(`Baris ${row.rowNumber}: ${row.errors[0]}`);
        }
      }
    }

    if (records.length === 0) {
      return NextResponse.json(
        {
          error:
            parseRowErrors[0] || 'Tidak ada data valid yang ditemukan untuk diimpor.',
          errors: parseRowErrors.slice(0, 10),
        },
        { status: 400 }
      );
    }

    if (records.length > MAX_BULK_LIMIT) {
      return NextResponse.json(
        { error: `Jumlah data impor maksimal ${MAX_BULK_LIMIT} baris per transaksi.` },
        { status: 400 }
      );
    }

    let importedCount = 0;
    let skippedCount = skippedFromParse;
    const errors: string[] = [...parseRowErrors];

    const salt = await bcrypt.genSalt(10);

    for (const item of records) {
      const cleanNimNip = sanitizeText(item.nim_nip);
      const cleanName = sanitizeText(item.name);
      const cleanEmail = item.email ? sanitizeText(item.email).toLowerCase() : null;

      if (!cleanNimNip || !cleanName) {
        skippedCount++;
        continue;
      }

      const existing = await prisma.user.findFirst({
        where: {
          OR: [
            { nim_nip: cleanNimNip },
            ...(cleanEmail ? [{ email: cleanEmail }] : []),
          ],
        },
        select: { id: true },
      });

      if (existing) {
        skippedCount++;
        continue;
      }

      try {
        const defaultPassword = getDefaultPassword(cleanNimNip);
        const password_hash = await bcrypt.hash(defaultPassword, salt);

        await prisma.user.create({
          data: {
            nim_nip: cleanNimNip,
            name: cleanName,
            email: cleanEmail,
            role: item.role || 'MAHASISWA',
            scope_level: item.role === 'AKADEMISI' ? item.scope_level || null : null,
            password_hash,
            must_change_pwd: true,
          },
        });
        importedCount++;
      } catch {
        skippedCount++;
        errors.push(`Gagal menambahkan ${cleanNimNip}: Data tidak valid atau terjadi konflik email.`);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Impor massal selesai: ${importedCount} user ditambahkan, ${skippedCount} dilewati.`,
      imported: importedCount,
      skipped: skippedCount,
      errors: errors.slice(0, 10),
    });
  } catch (error) {
    console.error('Bulk import error:', error);
    return NextResponse.json({ error: 'Gagal memproses impor massal user.' }, { status: 500 });
  }
}
