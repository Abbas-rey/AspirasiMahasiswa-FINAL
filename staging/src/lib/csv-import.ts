import Papa from 'papaparse';
import { Role, TargetLevel } from '@prisma/client';
import prisma from '@/lib/prisma';
import { sanitizeText } from '@/lib/security';

export interface ParsedCsvUserRow {
  rowNumber: number; // 1-based line number in CSV (header is row 1, data starts at row 2)
  nim_nip: string;
  name: string;
  email: string | null;
  role: Role;
  scope_level: TargetLevel | null;
  valid: boolean;
  errors: string[];
}

export interface CsvParsePreviewResult {
  headerError?: string;
  rows: ParsedCsvUserRow[];
  summary: {
    total: number;
    valid: number;
    invalid: number;
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseCsvScope(raw: string | undefined): TargetLevel | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase();
  if (!upper) return null;
  if (upper.includes('JURUSAN') || upper.includes('PRODI')) return 'JURUSAN';
  if (upper.includes('FAKULTAS') || upper === 'FST') return 'FAKULTAS';
  if (upper.includes('UNIVERSITAS') || upper.includes('PUSAT') || upper === 'UIN') return 'UNIVERSITAS';
  return null;
}

export function parseCsvRole(raw: string | undefined): { role: Role; valid: boolean } {
  if (!raw || !raw.trim()) return { role: 'MAHASISWA', valid: true };
  const upper = raw.trim().toUpperCase();
  if (upper === 'MAHASISWA' || upper === 'MHS') return { role: 'MAHASISWA', valid: true };
  if (upper === 'AKADEMISI' || upper === 'DOSEN' || upper === 'STAF') {
    return { role: 'AKADEMISI', valid: true };
  }
  if (upper === 'ADMIN') return { role: 'ADMIN', valid: true };
  return { role: 'MAHASISWA', valid: false };
}

/**
 * Parses CSV content strictly following RFC 4180 using PapaParse,
 * supporting UTF-8 BOM, quoted fields with commas (e.g. "Abbas, S.Kom., M.I.Kom., Ph.D."),
 * row-level column count checks, and database conflict detection.
 */
export async function parseAndValidateUsersCsv(
  rawCsvContent: string
): Promise<CsvParsePreviewResult> {
  // Strip UTF-8 BOM if present and trim outer blank lines
  const cleanContent = rawCsvContent.replace(/^\uFEFF/, '').trim();
  if (!cleanContent) {
    return {
      headerError: 'Konten CSV kosong. Silakan unggah atau tempel file CSV terlebih dahulu.',
      rows: [],
      summary: { total: 0, valid: 0, invalid: 0 },
    };
  }

  const parsed = Papa.parse<string[]>(cleanContent, {
    header: false,
    skipEmptyLines: 'greedy',
    quoteChar: '"',
    escapeChar: '"',
  });

  const data = parsed.data || [];
  if (data.length <= 1) {
    return {
      headerError: 'Data CSV hanya berisi header atau tidak memiliki baris data.',
      rows: [],
      summary: { total: 0, valid: 0, invalid: 0 },
    };
  }

  // Map PapaParse syntax errors by row index (0-based)
  const parseErrorsByRow = new Map<number, string>();
  for (const err of parsed.errors || []) {
    if (typeof err.row === 'number') {
      parseErrorsByRow.set(
        err.row,
        'Format CSV atau tanda kutip ganda tidak valid pada baris ini.'
      );
    }
  }

  const headerCols = data[0].map((h) => sanitizeText(h).toLowerCase());
  const expectedColCount = headerCols.length;

  const nimIdx = headerCols.findIndex((h) => h === 'nim_nip' || h === 'nim' || h === 'nip');
  const nameIdx = headerCols.findIndex((h) => h === 'nama' || h === 'name');
  const emailIdx = headerCols.findIndex((h) => h === 'email');
  const roleIdx = headerCols.findIndex((h) => h === 'role');
  const scopeIdx = headerCols.findIndex((h) => h === 'unit' || h === 'scope' || h === 'scope_level');

  if (nameIdx === -1 || (nimIdx === -1 && emailIdx === -1)) {
    return {
      headerError:
        'Header CSV wajib memiliki kolom "nama" (atau "name") dan "nim_nip" (atau "email").',
      rows: [],
      summary: { total: 0, valid: 0, invalid: 0 },
    };
  }

  const candidateNims: string[] = [];
  const candidateEmails: string[] = [];

  const preliminary: Array<{
    rowNumber: number;
    cols: string[];
    nim_nip: string;
    name: string;
    email: string | null;
    role: Role;
    scope_level: TargetLevel | null;
    errors: string[];
  }> = [];

  for (let i = 1; i < data.length; i++) {
    const rowNumber = i + 1;
    const cols = data[i].map((c) => sanitizeText(c));
    const rowErrors: string[] = [];

    const syntaxErr = parseErrorsByRow.get(i);
    if (syntaxErr) {
      rowErrors.push(syntaxErr);
    }

    if (cols.length !== expectedColCount) {
      rowErrors.push(
        `Jumlah kolom tidak sesuai (${cols.length} dari ${expectedColCount}). Pastikan nama yang mengandung koma diapit tanda kutip ganda ("...").`
      );
    }

    const rawName = nameIdx !== -1 && cols[nameIdx] !== undefined ? cols[nameIdx].trim() : '';
    const rawEmail = emailIdx !== -1 && cols[emailIdx] !== undefined ? cols[emailIdx].trim().toLowerCase() : '';
    let rawNim = nimIdx !== -1 && cols[nimIdx] !== undefined ? cols[nimIdx].trim() : '';

    // Support templates omitting nim_nip column by deriving identifier from email local-part if valid
    if (nimIdx === -1 && rawEmail) {
      rawNim = rawEmail.split('@')[0] || '';
    }

    if (!rawName) {
      rowErrors.push('Kolom nama wajib diisi.');
    }

    if (!rawNim) {
      rowErrors.push('Kolom NIM/NIP wajib diisi.');
    }

    if (rawEmail && !EMAIL_REGEX.test(rawEmail)) {
      rowErrors.push('Format email tidak valid.');
    }

    if (nimIdx === -1 && !rawEmail) {
      rowErrors.push('Email wajib diisi jika kolom NIM/NIP tidak disediakan.');
    }

    const roleRaw = roleIdx !== -1 ? cols[roleIdx] : undefined;
    const parsedRole = parseCsvRole(roleRaw);
    if (!parsedRole.valid) {
      rowErrors.push(`Role "${roleRaw}" tidak valid (gunakan MAHASISWA, AKADEMISI, atau ADMIN).`);
    }

    const scopeRaw = scopeIdx !== -1 ? cols[scopeIdx] : undefined;
    const parsedScope = parsedRole.role === 'AKADEMISI' ? parseCsvScope(scopeRaw) : null;
    if (parsedRole.role === 'AKADEMISI' && scopeRaw && !parsedScope) {
      rowErrors.push(`Unit "${scopeRaw}" tidak dikenali (gunakan JURUSAN, FAKULTAS, atau UNIVERSITAS).`);
    }

    if (rawNim) candidateNims.push(rawNim);
    if (rawEmail) candidateEmails.push(rawEmail);

    preliminary.push({
      rowNumber,
      cols,
      nim_nip: rawNim,
      name: rawName,
      email: rawEmail || null,
      role: parsedRole.role,
      scope_level: parsedScope,
      errors: rowErrors,
    });
  }

  // Batch-check existing conflicts in DB
  const [existingByNim, existingByEmail] = await Promise.all([
    candidateNims.length > 0
      ? prisma.user.findMany({
          where: { nim_nip: { in: candidateNims } },
          select: { nim_nip: true },
        })
      : Promise.resolve([]),
    candidateEmails.length > 0
      ? prisma.user.findMany({
          where: { email: { in: candidateEmails } },
          select: { email: true },
        })
      : Promise.resolve([]),
  ]);

  const dbNimSet = new Set(existingByNim.map((u) => u.nim_nip));
  const dbEmailSet = new Set(existingByEmail.map((u) => u.email?.toLowerCase()).filter(Boolean));
  const seenNims = new Set<string>();
  const seenEmails = new Set<string>();

  const rows: ParsedCsvUserRow[] = preliminary.map((row) => {
    const errors = [...row.errors];

    if (row.nim_nip) {
      if (dbNimSet.has(row.nim_nip)) {
        errors.push(`NIM/NIP "${row.nim_nip}" sudah terdaftar di sistem.`);
      } else if (seenNims.has(row.nim_nip)) {
        errors.push(`NIM/NIP "${row.nim_nip}" terduplikasi di dalam file CSV.`);
      }
      seenNims.add(row.nim_nip);
    }

    if (row.email) {
      if (dbEmailSet.has(row.email)) {
        errors.push(`Email "${row.email}" sudah terdaftar di sistem.`);
      } else if (seenEmails.has(row.email)) {
        errors.push(`Email "${row.email}" terduplikasi di dalam file CSV.`);
      }
      seenEmails.add(row.email);
    }

    return {
      rowNumber: row.rowNumber,
      nim_nip: row.nim_nip,
      name: row.name,
      email: row.email,
      role: row.role,
      scope_level: row.scope_level,
      valid: errors.length === 0,
      errors,
    };
  });

  const validCount = rows.filter((r) => r.valid).length;
  return {
    rows,
    summary: {
      total: rows.length,
      valid: validCount,
      invalid: rows.length - validCount,
    },
  };
}
