import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { parseAndValidateUsersCsv } from '@/lib/csv-import';

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Akses ditolak. Khusus Admin.' }, { status: 403 });
    }

    const body = await request.json();
    const csvContent = typeof body?.csv_content === 'string' ? body.csv_content : '';

    const result = await parseAndValidateUsersCsv(csvContent);
    if (result.headerError) {
      return NextResponse.json({ error: result.headerError }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error('CSV preview error:', error);
    return NextResponse.json(
      { error: 'Gagal mem-parsing file CSV.' },
      { status: 500 }
    );
  }
}
