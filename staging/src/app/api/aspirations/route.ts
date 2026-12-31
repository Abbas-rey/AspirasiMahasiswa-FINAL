import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { generateTicketCode, getJakartaDateTimeParts, validateIncidentDateTime } from '@/lib/utils';
import { AspirationStatus, TargetLevel } from '@prisma/client';
import {
  sanitizeText,
  checkRateLimit,
  getClientIp,
} from '@/lib/security';
import { validateAndStoreFiles, normalizeExternalUrl } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Tidak terautentikasi.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const searchRaw = searchParams.get('search') || '';
    const search = sanitizeText(searchRaw);
    const targetLevel = searchParams.get('target_level');
    const categoryId = searchParams.get('category_id');
    const status = searchParams.get('status');
    const view = searchParams.get('view') || 'active';
    const isSummary = searchParams.get('summary') === '1';

    // Role MAHASISWA: strictly filter by their own user_id (IDOR Prevention)
    if (session.role === 'MAHASISWA') {
      const whereClause = {
        user_id: session.id,
        ...(search && {
          OR: [
            { title: { contains: search, mode: 'insensitive' as const } },
            { ticket_code: { contains: search, mode: 'insensitive' as const } },
          ],
        }),
      };

      const aspirations = isSummary
        ? await prisma.aspiration.findMany({
            where: whereClause,
            select: {
              id: true,
              ticket_code: true,
              title: true,
              description: true,
              target_level: true,
              current_status: true,
              is_anonymous: true,
              incident_date: true,
              incident_time: true,
              drive_link: true,
              resolution_drive_link: true,
              created_at: true,
              updated_at: true,
              category_id: true,
              category: {
                select: { id: true, category_name: true },
              },
              attachments: {
                where: { kind: 'RESOLUTION' },
                select: { kind: true },
                take: 1,
              },
              dispositions: {
                select: { id: true },
                take: 1,
              },
              responses: {
                select: { id: true },
                take: 1,
              },
              status_logs: {
                select: { status: true, updated_by_name: true },
              },
            },
            orderBy: { created_at: 'desc' },
          })
        : await prisma.aspiration.findMany({
            where: whereClause,
            include: {
              category: true,
              attachments: true,
              dispositions: {
                orderBy: { created_at: 'asc' },
              },
              status_logs: {
                orderBy: { changed_at: 'desc' },
              },
              responses: {
                include: {
                  responder: {
                    select: { name: true, role: true, scope_level: true },
                  },
                },
                orderBy: { responded_at: 'desc' },
              },
            },
            orderBy: { created_at: 'desc' },
          });

      return NextResponse.json({ aspirations });
    }

    // Role AKADEMISI: strict RBAC & data scoping enforcement
    if (session.role === 'AKADEMISI') {
      if (!session.scope_level) {
        return NextResponse.json(
          { error: 'Akun akademisi Anda belum memiliki ranah kewenangan (Jurusan/Fakultas/Universitas).' },
          { status: 403 }
        );
      }

      const whereClause: any = {};

      if (view === 'transferred') {
        // Read-only history of aspirations transferred OUT from this scope to another unit
        whereClause.target_level = { not: session.scope_level };
        whereClause.dispositions = {
          some: { from_level: session.scope_level },
        };
      } else {
        // Active queue strictly isolated to this user's own scope_level
        whereClause.target_level = session.scope_level;
      }

      if (search) {
        whereClause.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { ticket_code: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ];
      }

      if (categoryId && categoryId !== 'ALL') {
        const parsedCatId = parseInt(categoryId, 10);
        if (!isNaN(parsedCatId)) {
          whereClause.category_id = parsedCatId;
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
      if (status && status !== 'ALL' && validStatuses.includes(status as AspirationStatus)) {
        whereClause.current_status = status as AspirationStatus;
      }

      const aspirations = isSummary
        ? await prisma.aspiration.findMany({
            where: whereClause,
            select: {
              id: true,
              ticket_code: true,
              title: true,
              description: true,
              target_level: true,
              current_status: true,
              is_anonymous: true,
              created_at: true,
              updated_at: true,
              category_id: true,
              category: {
                select: { id: true, category_name: true },
              },
              user: {
                select: {
                  id: true,
                  name: true,
                  nim_nip: true,
                },
              },
              dispositions: {
                orderBy: { created_at: 'desc' },
                take: 1,
                select: {
                  id: true,
                  from_level: true,
                  to_level: true,
                  created_at: true,
                },
              },
            },
            orderBy: { created_at: 'desc' },
          })
        : await prisma.aspiration.findMany({
            where: whereClause,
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
              attachments: true,
              dispositions: {
                orderBy: { created_at: 'asc' },
              },
              status_logs: {
                orderBy: { changed_at: 'desc' },
              },
              responses: {
                include: {
                  responder: {
                    select: { name: true, role: true, scope_level: true },
                  },
                },
                orderBy: { responded_at: 'desc' },
              },
            },
            orderBy: { created_at: 'desc' },
          });

      const sanitizedAspirations = aspirations.map((item) => {
        const base = item.is_anonymous
          ? {
              ...item,
              user: {
                id: 'ANONYMOUS',
                name: 'Mahasiswa (Anonim)',
                nim_nip: '******',
                email: null,
              },
            }
          : item;
        return {
          ...base,
          is_read_only_transferred: view === 'transferred',
        };
      });

      return NextResponse.json({ aspirations: sanitizedAspirations });
    }

    // Role ADMIN: full view with optional filters
    if (session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
    }

    const whereClause: any = {};

    if (search) {
      whereClause.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { ticket_code: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const validTargetLevels: TargetLevel[] = ['JURUSAN', 'FAKULTAS', 'UNIVERSITAS'];
    if (targetLevel && targetLevel !== 'ALL' && validTargetLevels.includes(targetLevel as TargetLevel)) {
      whereClause.target_level = targetLevel as TargetLevel;
    }

    if (categoryId && categoryId !== 'ALL') {
      const parsedCatId = parseInt(categoryId, 10);
      if (!isNaN(parsedCatId)) {
        whereClause.category_id = parsedCatId;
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
    if (status && status !== 'ALL' && validStatuses.includes(status as AspirationStatus)) {
      whereClause.current_status = status as AspirationStatus;
    }

    const aspirations = await prisma.aspiration.findMany({
      where: whereClause,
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
        attachments: true,
        dispositions: {
          orderBy: { created_at: 'asc' },
        },
        status_logs: {
          orderBy: { changed_at: 'desc' },
        },
        responses: {
          include: {
            responder: {
              select: { name: true, role: true, scope_level: true },
            },
          },
          orderBy: { responded_at: 'desc' },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    return NextResponse.json({ aspirations });
  } catch (error) {
    console.error('Fetch aspirations error:', error);
    return NextResponse.json({ error: 'Gagal memuat daftar aspirasi.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'MAHASISWA') {
      return NextResponse.json(
        { error: 'Akses ditolak. Hanya mahasiswa yang dapat mengajukan aspirasi.' },
        { status: 403 }
      );
    }

    // Rate limit submission: max 5 submissions per user/IP per 5 minutes
    const clientIp = getClientIp(request.headers);
    const rateCheck = checkRateLimit(`submit_asp_${session.id}_${clientIp}`, 5, 300);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak pengajuan dalam waktu singkat. Silakan tunggu ${rateCheck.retryAfterSeconds} detik.` },
        { status: 429 }
      );
    }

    const contentType = request.headers.get('content-type') || '';
    let title = '';
    let description = '';
    let incident_date_raw = '';
    let incident_time = '';
    let target_level: TargetLevel = 'JURUSAN';
    let category_id = 1;
    let is_anonymous = false;
    let drive_link = '';
    let rawFiles: File[] = [];
    let uploadedFiles: Array<{ name: string; path: string; type: string; size: number }> = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      title = (formData.get('title') as string) || '';
      description = (formData.get('description') as string) || '';
      incident_date_raw = (formData.get('incident_date') as string) || '';
      incident_time = (formData.get('incident_time') as string) || '';
      drive_link = (formData.get('drive_link') as string) || '';
      const rawTarget = (formData.get('target_level') as string) || 'JURUSAN';
      if (['JURUSAN', 'FAKULTAS', 'UNIVERSITAS'].includes(rawTarget)) {
        target_level = rawTarget as TargetLevel;
      }
      category_id = parseInt((formData.get('category_id') as string) || '1', 10);
      is_anonymous = formData.get('is_anonymous') === 'true';

      rawFiles = [
        ...formData.getAll('files'),
        ...formData.getAll('file'),
      ].filter((item): item is File => item instanceof File && item.size > 0);
    } else {
      const body = await request.json();
      title = body.title || '';
      description = body.description || '';
      incident_date_raw = body.incident_date || '';
      incident_time = body.incident_time || '';
      drive_link = body.drive_link || '';
      if (['JURUSAN', 'FAKULTAS', 'UNIVERSITAS'].includes(body.target_level)) {
        target_level = body.target_level as TargetLevel;
      }
      category_id = Number(body.category_id) || 1;
      is_anonymous = Boolean(body.is_anonymous);
    }

    const cleanTitle = sanitizeText(title);
    const cleanDescription = sanitizeText(description);
    const cleanIncidentTime = sanitizeText(incident_time);

    if (!cleanTitle || cleanTitle.length === 0) {
      return NextResponse.json({ error: 'Judul aspirasi wajib diisi.' }, { status: 400 });
    }
    if (cleanTitle.length > 120) {
      return NextResponse.json({ error: 'Judul aspirasi maksimal 120 karakter.' }, { status: 400 });
    }
    if (!cleanDescription || cleanDescription.length === 0) {
      return NextResponse.json({ error: 'Detail kejadian wajib diisi.' }, { status: 400 });
    }
    if (cleanDescription.length > 2000) {
      return NextResponse.json({ error: 'Detail kejadian maksimal 2000 karakter.' }, { status: 400 });
    }

    const effectiveIncidentDate = incident_date_raw.trim() || getJakartaDateTimeParts().date;
    const dateTimeValidation = validateIncidentDateTime(effectiveIncidentDate, cleanIncidentTime);
    if (!dateTimeValidation.valid || !dateTimeValidation.parsedDate) {
      return NextResponse.json(
        { error: dateTimeValidation.error || 'Tanggal atau waktu kejadian tidak valid.' },
        { status: 400 }
      );
    }

    let ticket_code = generateTicketCode();
    const [categoryExists, initialExistingTicket] = await Promise.all([
      prisma.category.findUnique({
        where: { id: category_id },
        select: { id: true },
      }),
      prisma.aspiration.findUnique({
        where: { ticket_code },
        select: { id: true },
      }),
    ]);

    if (!categoryExists) {
      return NextResponse.json({ error: 'Kategori yang dipilih tidak valid.' }, { status: 400 });
    }

    const normalizedDrive = normalizeExternalUrl(sanitizeText(drive_link));
    if (normalizedDrive.error) {
      return NextResponse.json({ error: normalizedDrive.error }, { status: 400 });
    }

    if (rawFiles.length > 0) {
      const storeResult = await validateAndStoreFiles(rawFiles, 'submissions', 0);
      if (storeResult.error) {
        return NextResponse.json({ error: storeResult.error }, { status: 400 });
      }
      uploadedFiles = storeResult.uploaded;
    }

    let exists = initialExistingTicket;
    while (exists) {
      ticket_code = generateTicketCode();
      exists = await prisma.aspiration.findUnique({
        where: { ticket_code },
        select: { id: true },
      });
    }

    const incidentDate = dateTimeValidation.parsedDate;
    const normalizedIncidentTime = dateTimeValidation.normalizedTime || 'Waktu tidak dispesifikasikan';

    const newAspiration = await prisma.aspiration.create({
      data: {
        ticket_code,
        user_id: session.id,
        category_id,
        target_level,
        is_anonymous,
        title: cleanTitle,
        description: cleanDescription,
        incident_date: incidentDate,
        incident_time: normalizedIncidentTime,
        current_status: 'DITERIMA',
        drive_link: normalizedDrive.url,
        status_logs: {
          create: {
            status: 'DITERIMA',
            note: 'Aspirasi telah berhasil dikirim dan diverifikasi sistem ASMA.',
            updated_by_name: 'Sistem ASMA',
          },
        },
        ...(uploadedFiles.length > 0 && {
          attachments: {
            create: uploadedFiles.map((f) => ({
              kind: 'SUBMISSION',
              uploaded_by_id: session.id,
              file_name: f.name,
              file_path: f.path,
              file_type: f.type,
              file_size: f.size,
            })),
          },
        }),
      },
      include: {
        category: true,
        attachments: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Aspirasi berhasil dikirim.',
        ticket_code: newAspiration.ticket_code,
        aspiration: newAspiration,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create aspiration error:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat mengirim aspirasi.' },
      { status: 500 }
    );
  }
}
