import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateTicketCode(): string {
  const year = new Date().getFullYear();
  const chars = '0123456789';
  let randomPart = '';
  for (let i = 0; i < 6; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `ASP-${year}-${randomPart}`;
}

export function getDefaultPassword(nimNip: string): string {
  return `Uin${nimNip.trim()}`;
}

const DATE_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
});

const JAKARTA_PARTS_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '-';
  const d = new Date(date);
  return DATE_FORMATTER.format(d);
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '-';
  const d = new Date(date);
  return DATE_TIME_FORMATTER.format(d) + ' WIB';
}

export interface PasswordValidationResult {
  isValid: boolean;
  hasMinLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
  hasNoSpaces: boolean;
  error?: string;
}

export function validatePasswordRules(password: string): PasswordValidationResult {
  const pwd = password || '';
  const hasMinLength = pwd.length >= 8;
  const hasUppercase = /[A-Z]/.test(pwd);
  const hasLowercase = /[a-z]/.test(pwd);
  const hasNumber = /[0-9]/.test(pwd);
  const hasSymbol = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`^]/.test(pwd);
  const hasNoSpaces = pwd.length > 0 && !/\s/.test(pwd);

  const isValid =
    hasMinLength &&
    hasUppercase &&
    hasLowercase &&
    hasNumber &&
    hasSymbol &&
    hasNoSpaces;

  let error: string | undefined;
  if (!pwd) {
    error = 'Password baru wajib diisi.';
  } else if (!hasMinLength) {
    error = 'Password baru minimal harus 8 karakter.';
  } else if (!hasUppercase) {
    error = 'Password harus mengandung minimal 1 huruf besar (A-Z).';
  } else if (!hasLowercase) {
    error = 'Password harus mengandung minimal 1 huruf kecil (a-z).';
  } else if (!hasNumber) {
    error = 'Password harus mengandung minimal 1 angka (0-9).';
  } else if (!hasSymbol) {
    error = 'Password harus mengandung minimal 1 simbol / karakter khusus (!@#$%^&* dll).';
  } else if (!hasNoSpaces) {
    error = 'Password tidak boleh mengandung spasi.';
  }

  return {
    isValid,
    hasMinLength,
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasSymbol,
    hasNoSpaces,
    error,
  };
}

export interface JakartaDateTimeParts {
  date: string; // YYYY-MM-DD in Asia/Jakarta (WIB)
  time: string; // HH:MM (24h) in Asia/Jakarta (WIB)
  minutesOfDay: number;
}

export function getJakartaDateTimeParts(now: Date = new Date()): JakartaDateTimeParts {
  const parts = JAKARTA_PARTS_FORMATTER.formatToParts(now);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || '00';
  const year = get('year');
  const month = get('month');
  const day = get('day');
  const hourNum = Number(get('hour')) % 24;
  const minuteNum = Number(get('minute'));
  const hour = String(hourNum).padStart(2, '0');
  const minute = String(minuteNum).padStart(2, '0');

  return {
    date: `${year}-${month}-${day}`,
    time: `${hour}:${minute}`,
    minutesOfDay: hourNum * 60 + minuteNum,
  };
}

export interface IncidentDateTimeValidationResult {
  valid: boolean;
  field?: 'incidentDate' | 'incidentTime';
  error?: string;
  parsedDate?: Date;
  normalizedTime?: string;
}

export function validateIncidentDateTime(
  dateStr: string,
  timeStr?: string | null,
  now: Date = new Date()
): IncidentDateTimeValidationResult {
  const trimmedDate = (dateStr || '').trim();
  const matchDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmedDate);
  if (!matchDate) {
    return {
      valid: false,
      field: 'incidentDate',
      error: 'Format tanggal kejadian tidak valid.',
    };
  }

  const year = Number(matchDate[1]);
  const month = Number(matchDate[2]);
  const day = Number(matchDate[3]);
  const checkUtc = new Date(Date.UTC(year, month - 1, day));
  if (
    checkUtc.getUTCFullYear() !== year ||
    checkUtc.getUTCMonth() !== month - 1 ||
    checkUtc.getUTCDate() !== day
  ) {
    return {
      valid: false,
      field: 'incidentDate',
      error: 'Tanggal kejadian tidak valid.',
    };
  }

  const nowWib = getJakartaDateTimeParts(now);
  if (trimmedDate > nowWib.date) {
    return {
      valid: false,
      field: 'incidentDate',
      error: 'Tanggal kejadian tidak boleh di masa depan.',
    };
  }

  const trimmedTime = (timeStr || '').trim();
  let normalizedTime = '';
  if (trimmedTime) {
    const matchTime = /^(\d{1,2})[:.](\d{2})(?:\s*WIB)?$/i.exec(trimmedTime);
    if (matchTime) {
      const hour = Number(matchTime[1]);
      const minute = Number(matchTime[2]);
      if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
        return {
          valid: false,
          field: 'incidentTime',
          error: 'Format waktu kejadian tidak valid (gunakan 00:00 - 23:59).',
        };
      }
      if (trimmedDate === nowWib.date && hour * 60 + minute > nowWib.minutesOfDay) {
        return {
          valid: false,
          field: 'incidentTime',
          error: 'Waktu kejadian tidak boleh di masa depan untuk tanggal hari ini.',
        };
      }
      normalizedTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} WIB`;
    } else {
      normalizedTime = trimmedTime;
    }
  }

  return {
    valid: true,
    parsedDate: new Date(`${trimmedDate}T00:00:00+07:00`),
    normalizedTime,
  };
}

export const INITIAL_SYSTEM_STATUS_ACTOR = 'Sistem ASMA';

export interface AspirationDeletionCheckInput {
  current_status: string;
  resolution_drive_link?: string | null;
  responses?: Array<unknown> | null;
  dispositions?: Array<unknown> | null;
  attachments?: Array<{ kind?: string | null }> | null;
  status_logs?: Array<{ status?: string | null; updated_by_name?: string | null }> | null;
}

/**
 * Mahasiswa hanya boleh menghapus aspirasi yang benar-benar belum diproses sama sekali
 * (masih berstatus DITERIMA dan belum ada tanggapan, disposisi, bukti penyelesaian,
 * maupun log status dari akademisi/admin).
 */
export function canMahasiswaDeleteAspiration(
  aspiration: AspirationDeletionCheckInput | null | undefined
): boolean {
  if (!aspiration) return false;
  if (aspiration.current_status !== 'DITERIMA') return false;
  if (aspiration.resolution_drive_link && aspiration.resolution_drive_link.trim().length > 0) {
    return false;
  }
  if ((aspiration.responses?.length ?? 0) > 0) return false;
  if ((aspiration.dispositions?.length ?? 0) > 0) return false;
  if (aspiration.attachments?.some((att) => att.kind === 'RESOLUTION')) return false;
  if (
    aspiration.status_logs?.some(
      (log) =>
        log.status !== 'DITERIMA' ||
        (log.updated_by_name ?? '').trim() !== INITIAL_SYSTEM_STATUS_ACTOR
    )
  ) {
    return false;
  }
  return true;
}
