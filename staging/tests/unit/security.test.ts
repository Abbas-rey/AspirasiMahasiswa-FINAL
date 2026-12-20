import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateFileMagicBytes,
  sanitizeFileName,
  sanitizeText,
  checkRateLimit,
  resetRateLimit,
  getClientIp,
  generateSecureId,
} from '../../src/lib/security.ts';

describe('Security Module — validateFileMagicBytes', () => {
  it('menerima file JPEG dengan signature FF D8 FF', () => {
    const jpgBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
    const res = validateFileMagicBytes(jpgBuffer);
    assert.equal(res.isValid, true);
    assert.equal(res.ext, '.jpg');
    assert.equal(res.mime, 'image/jpeg');
  });

  it('menerima file PNG dengan signature 89 50 4E 47 0D 0A 1A 0A', () => {
    const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const res = validateFileMagicBytes(pngBuffer);
    assert.equal(res.isValid, true);
    assert.equal(res.ext, '.png');
    assert.equal(res.mime, 'image/png');
  });

  it('menerima file PDF dengan signature %PDF', () => {
    const pdfBuffer = Buffer.from('%PDF-1.7\n1 0 obj', 'utf8');
    const res = validateFileMagicBytes(pdfBuffer);
    assert.equal(res.isValid, true);
    assert.equal(res.ext, '.pdf');
    assert.equal(res.mime, 'application/pdf');
  });

  it('menerima file WEBP dengan signature RIFF....WEBP', () => {
    const webpBuffer = Buffer.from([
      0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    const res = validateFileMagicBytes(webpBuffer);
    assert.equal(res.isValid, true);
    assert.equal(res.ext, '.webp');
    assert.equal(res.mime, 'image/webp');
  });

  it('menolak file spoofed (misal skrip HTML/JS disamarkan jadi .jpg)', () => {
    const fakeBuffer = Buffer.from('<script>alert(1)</script>', 'utf8');
    const res = validateFileMagicBytes(fakeBuffer);
    assert.equal(res.isValid, false);
    assert.ok(res.error);
  });

  it('menolak buffer kosong atau terlalu kecil', () => {
    const emptyBuffer = Buffer.from([0x01, 0x02]);
    const res = validateFileMagicBytes(emptyBuffer);
    assert.equal(res.isValid, false);
  });
});

describe('Security Module — Sanitasi Input & Nama File', () => {
  it('mencegah path traversal dan karakter berbahaya pada nama file', () => {
    const dirty = '../../etc/<script>passwd?.png';
    const clean = sanitizeFileName(dirty);
    assert.ok(!clean.includes('..'));
    assert.ok(!clean.includes('/'));
    assert.ok(!clean.includes('<'));
    assert.ok(!clean.includes('>'));
  });

  it('mengembalikan nama default jika nama file kosong', () => {
    assert.equal(sanitizeFileName(''), 'dokumen_lampiran');
  });

  it('menghapus karakter kontrol dan merapikan spasi pada sanitizeText', () => {
    assert.equal(sanitizeText('  Halo\x00\x07 Dunia  '), 'Halo Dunia');
    assert.equal(sanitizeText(null), '');
  });
});

describe('Security Module — Rate Limiter & IP Extraction', () => {
  it('memblokir percobaan login setelah melewati batas maxAttempts dan pulih setelah reset', () => {
    const id = `staging-test-${generateSecureId()}`;
    const first = checkRateLimit(id, 2, 60);
    const second = checkRateLimit(id, 2, 60);
    const third = checkRateLimit(id, 2, 60);

    assert.equal(first.allowed, true);
    assert.equal(first.remaining, 1);
    assert.equal(second.allowed, true);
    assert.equal(second.remaining, 0);
    assert.equal(third.allowed, false);
    assert.ok(third.retryAfterSeconds > 0);

    resetRateLimit(id);
    const afterReset = checkRateLimit(id, 2, 60);
    assert.equal(afterReset.allowed, true);
  });

  it('mengekstrak IP klien dari x-forwarded-for, x-real-ip, dan fallback 127.0.0.1', () => {
    const h1 = new Headers({ 'x-forwarded-for': '203.0.113.10, 10.0.0.1' });
    assert.equal(getClientIp(h1), '203.0.113.10');

    const h2 = new Headers({ 'x-real-ip': '198.51.100.25' });
    assert.equal(getClientIp(h2), '198.51.100.25');

    const h3 = new Headers();
    assert.equal(getClientIp(h3), '127.0.0.1');
  });
});
