import fs from 'fs';
import path from 'path';
import {
  validateFileMagicBytes,
  sanitizeFileName,
  generateSecureId,
} from '@/lib/security';

export const MAX_ATTACHMENT_FILES = 5;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MiB = 10,485,760 bytes

export interface StoredAttachmentResult {
  name: string;
  path: string;
  type: string;
  size: number;
}

/**
 * Validates and persists uploaded attachment files (PDF/JPG/PNG/WEBP, max 5 files, <= 10 MiB).
 * Uses Supabase Storage REST API if configured via SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY,
 * otherwise writes to local public/uploads/ and falls back to Base64 data URI on read-only runtimes.
 */
export async function validateAndStoreFiles(
  files: File[],
  folderPrefix: string = 'attachments',
  existingCount: number = 0
): Promise<{ uploaded: StoredAttachmentResult[]; error?: string }> {
  const validFiles = files.filter((item): item is File => item instanceof File && item.size > 0);

  if (existingCount + validFiles.length > MAX_ATTACHMENT_FILES) {
    return {
      uploaded: [],
      error: `Maksimal ${MAX_ATTACHMENT_FILES} file bukti yang diperbolehkan (saat ini sudah ada ${existingCount} file).`,
    };
  }

  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '');
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseBucket = process.env.SUPABASE_STORAGE_BUCKET || 'asma-attachments';
  const useSupabaseStorage = Boolean(supabaseUrl && supabaseServiceKey);

  const uploadDir = path.join(process.cwd(), 'public', 'uploads');
  let isFilesystemWritable = !useSupabaseStorage;
  if (isFilesystemWritable) {
    try {
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
    } catch {
      isFilesystemWritable = false;
    }
  }

  const uploaded: StoredAttachmentResult[] = [];

  for (const file of validFiles) {
    // Strictly greater than: files of exactly 10 MiB (10,485,760 bytes) are accepted
    if (file.size > MAX_ATTACHMENT_BYTES) {
      return {
        uploaded: [],
        error: `Ukuran file "${file.name}" melebihi batas maksimal 10MB (10.485.760 bytes).`,
      };
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const magicValidation = validateFileMagicBytes(buffer);
    if (!magicValidation.isValid) {
      return {
        uploaded: [],
        error: `Format file "${file.name}" tidak valid. Hanya JPG, PNG, PDF, atau WEBP asli yang diperbolehkan.`,
      };
    }

    const safeExt = magicValidation.ext;
    const sanitizedOriginalName = sanitizeFileName(file.name);
    const uniqueFileName = `${generateSecureId()}${safeExt}`;
    let filePath = `/uploads/${uniqueFileName}`;

    if (useSupabaseStorage && supabaseUrl && supabaseServiceKey) {
      const objectPath = `${folderPrefix}/${uniqueFileName}`;
      try {
        const res = await fetch(
          `${supabaseUrl}/storage/v1/object/${supabaseBucket}/${objectPath}`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${supabaseServiceKey}`,
              apikey: supabaseServiceKey,
              'Content-Type': magicValidation.mime,
              'x-upsert': 'false',
            },
            body: buffer,
          }
        );

        if (res.ok) {
          filePath = `${supabaseUrl}/storage/v1/object/public/${supabaseBucket}/${objectPath}`;
        } else {
          // Graceful fallback if bucket isn't created yet
          console.warn('Supabase storage upload returned status:', res.status, await res.text());
          filePath = `data:${magicValidation.mime};base64,${buffer.toString('base64')}`;
        }
      } catch (err) {
        console.warn('Supabase storage upload error, falling back to data URI:', err);
        filePath = `data:${magicValidation.mime};base64,${buffer.toString('base64')}`;
      }
    } else if (isFilesystemWritable) {
      try {
        const fullPath = path.join(uploadDir, uniqueFileName);
        fs.writeFileSync(fullPath, buffer);
      } catch {
        filePath = `data:${magicValidation.mime};base64,${buffer.toString('base64')}`;
      }
    } else {
      filePath = `data:${magicValidation.mime};base64,${buffer.toString('base64')}`;
    }

    uploaded.push({
      name: sanitizedOriginalName,
      path: filePath,
      type: magicValidation.mime,
      size: file.size,
    });
  }

  return { uploaded };
}

/**
 * Deletes a stored attachment from local disk or Supabase Storage when removing an aspiration.
 */
export async function deleteStoredFile(filePath: string | null | undefined): Promise<void> {
  if (!filePath) return;

  try {
    if (filePath.startsWith('/uploads/')) {
      const fileName = path.basename(filePath);
      const fullPath = path.join(process.cwd(), 'public', 'uploads', fileName);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
      return;
    }

    const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '');
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseBucket = process.env.SUPABASE_STORAGE_BUCKET || 'asma-attachments';

    if (
      supabaseUrl &&
      supabaseServiceKey &&
      filePath.startsWith(`${supabaseUrl}/storage/v1/object/public/${supabaseBucket}/`)
    ) {
      const objectPath = filePath.replace(
        `${supabaseUrl}/storage/v1/object/public/${supabaseBucket}/`,
        ''
      );
      await fetch(`${supabaseUrl}/storage/v1/object/${supabaseBucket}/${objectPath}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${supabaseServiceKey}`,
          apikey: supabaseServiceKey,
        },
      });
    }
  } catch (err) {
    console.error('Failed to delete stored file:', err);
  }
}

/**
 * Validates and normalizes an optional external Google Drive / Cloud URL.
 */
export function normalizeExternalUrl(rawUrl: string | null | undefined): {
  url: string | null;
  error?: string;
} {
  if (!rawUrl || !rawUrl.trim()) {
    return { url: null };
  }
  const trimmed = rawUrl.trim();
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { url: null, error: 'Tautan harus menggunakan protokol http:// atau https://.' };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return { url: null, error: 'Format tautan Google Drive / URL eksternal tidak valid.' };
    }
    return { url: parsed.toString() };
  } catch {
    return { url: null, error: 'Format tautan Google Drive / URL eksternal tidak valid.' };
  }
}
