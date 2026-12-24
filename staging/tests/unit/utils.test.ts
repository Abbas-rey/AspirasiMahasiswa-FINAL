import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateTicketCode,
  getDefaultPassword,
  validatePasswordRules,
  formatDate,
  formatDateTime,
  validateIncidentDateTime,
  canMahasiswaDeleteAspiration,
} from '../../src/lib/utils.ts';

describe('Utils Module — Tiket & Password Default', () => {
  it('menghasilkan kode tiket dengan format resmi ASP-YYYY-XXXXXX', () => {
    const code = generateTicketCode();
    const year = new Date().getFullYear();
    assert.match(code, new RegExp(`^ASP-${year}-\\d{6}$`));
  });

  it('menghasilkan password default Uin<NIM/NIP> tanpa spasi pinggir', () => {
    assert.equal(getDefaultPassword(' 11230910000001 '), 'Uin11230910000001');
  });
});

describe('Utils Module — Kebijakan Password 6 Kriteria', () => {
  it('menerima password kuat yang memenuhi seluruh 6 kriteria', () => {
    const res = validatePasswordRules('AsmaUin#2026');
    assert.equal(res.isValid, true);
    assert.equal(res.hasMinLength, true);
    assert.equal(res.hasUppercase, true);
    assert.equal(res.hasLowercase, true);
    assert.equal(res.hasNumber, true);
    assert.equal(res.hasSymbol, true);
    assert.equal(res.hasNoSpaces, true);
    assert.equal(res.error, undefined);
  });

  it('menolak password kurang dari 8 karakter', () => {
    const res = validatePasswordRules('Ab1!567');
    assert.equal(res.isValid, false);
    assert.equal(res.hasMinLength, false);
  });

  it('menolak password tanpa huruf besar', () => {
    const res = validatePasswordRules('asmauin#2026');
    assert.equal(res.isValid, false);
    assert.equal(res.hasUppercase, false);
  });

  it('menolak password tanpa huruf kecil', () => {
    const res = validatePasswordRules('ASMAUIN#2026');
    assert.equal(res.isValid, false);
    assert.equal(res.hasLowercase, false);
  });

  it('menolak password tanpa angka', () => {
    const res = validatePasswordRules('AsmaUin#Jkt');
    assert.equal(res.isValid, false);
    assert.equal(res.hasNumber, false);
  });

  it('menolak password tanpa simbol khusus', () => {
    const res = validatePasswordRules('AsmaUin2026');
    assert.equal(res.isValid, false);
    assert.equal(res.hasSymbol, false);
  });

  it('menolak password yang mengandung spasi', () => {
    const res = validatePasswordRules('Asma Uin#2026');
    assert.equal(res.isValid, false);
    assert.equal(res.hasNoSpaces, false);
  });
});

describe('Utils Module — Format Tanggal & Waktu WIB', () => {
  it('mengembalikan tanda "-" untuk input null atau undefined', () => {
    assert.equal(formatDate(null), '-');
    assert.equal(formatDateTime(undefined), '-');
  });

  it('memformat tanggal dan waktu dengan akhiran WIB', () => {
    const formatted = formatDateTime('2026-12-20T02:30:00.000Z');
    assert.ok(formatted.endsWith('WIB'));
    assert.ok(formatted.includes('2026'));
  });
});

describe('Utils Module — Validasi Tanggal & Waktu Kejadian (Anti Masa Depan)', () => {
  // 2026-12-23 14:30 WIB (= 2026-12-23T07:30:00.000Z)
  const fixedNow = new Date('2026-12-23T07:30:00.000Z');

  it('menerima tanggal lampau dengan waktu kapan saja', () => {
    const res = validateIncidentDateTime('2026-12-22', '23:45', fixedNow);
    assert.equal(res.valid, true);
    assert.equal(res.normalizedTime, '23:45 WIB');
  });

  it('menerima tanggal hari ini dengan waktu sebelum atau sama dengan sekarang (WIB)', () => {
    const res = validateIncidentDateTime('2026-12-23', '14:30', fixedNow);
    assert.equal(res.valid, true);
    assert.equal(res.normalizedTime, '14:30 WIB');
  });

  it('menolak tanggal kejadian di masa depan', () => {
    const res = validateIncidentDateTime('2026-12-24', '09:00', fixedNow);
    assert.equal(res.valid, false);
    assert.equal(res.field, 'incidentDate');
  });

  it('menolak waktu kejadian di masa depan pada tanggal hari ini (WIB)', () => {
    const res = validateIncidentDateTime('2026-12-23', '14:31', fixedNow);
    assert.equal(res.valid, false);
    assert.equal(res.field, 'incidentTime');
  });

  it('menolak tanggal kalender tidak valid dan jam di luar 00:00-23:59', () => {
    const badDate = validateIncidentDateTime('2026-02-30', '', fixedNow);
    assert.equal(badDate.valid, false);
    assert.equal(badDate.field, 'incidentDate');

    const badTime = validateIncidentDateTime('2026-12-22', '25:99', fixedNow);
    assert.equal(badTime.valid, false);
    assert.equal(badTime.field, 'incidentTime');
  });
});

describe('Utils Module — Aturan Hapus Aspirasi Mahasiswa', () => {
  it('mengizinkan hapus saat aspirasi masih DITERIMA murni dan belum disentuh akademisi', () => {
    assert.equal(
      canMahasiswaDeleteAspiration({
        current_status: 'DITERIMA',
        resolution_drive_link: null,
        responses: [],
        dispositions: [],
        attachments: [{ kind: 'SUBMISSION' }],
        status_logs: [{ status: 'DITERIMA', updated_by_name: 'Sistem ASMA' }],
      }),
      true
    );
  });

  it('menolak hapus saat status sudah DIALIHKAN, DIPROSES, DITINDAKLANJUTI, SELESAI, atau DITOLAK', () => {
    for (const status of ['DIALIHKAN', 'DIPROSES', 'DITINDAKLANJUTI', 'SELESAI', 'DITOLAK']) {
      assert.equal(
        canMahasiswaDeleteAspiration({
          current_status: status,
          responses: [],
          dispositions: [],
          attachments: [],
          status_logs: [{ status: 'DITERIMA', updated_by_name: 'Sistem ASMA' }],
        }),
        false,
        `Status ${status} seharusnya tidak boleh dihapus mahasiswa`
      );
    }
  });

  it('menolak hapus meski status masih DITERIMA jika sudah ada tanggapan, disposisi, bukti penyelesaian, atau log akademisi', () => {
    assert.equal(
      canMahasiswaDeleteAspiration({
        current_status: 'DITERIMA',
        responses: [{ id: 'resp-1' }],
        dispositions: [],
        attachments: [],
        status_logs: [{ status: 'DITERIMA', updated_by_name: 'Sistem ASMA' }],
      }),
      false
    );

    assert.equal(
      canMahasiswaDeleteAspiration({
        current_status: 'DITERIMA',
        responses: [],
        dispositions: [{ id: 'disp-1' }],
        attachments: [],
        status_logs: [{ status: 'DITERIMA', updated_by_name: 'Sistem ASMA' }],
      }),
      false
    );

    assert.equal(
      canMahasiswaDeleteAspiration({
        current_status: 'DITERIMA',
        responses: [],
        dispositions: [],
        attachments: [{ kind: 'RESOLUTION' }],
        status_logs: [{ status: 'DITERIMA', updated_by_name: 'Sistem ASMA' }],
      }),
      false
    );

    assert.equal(
      canMahasiswaDeleteAspiration({
        current_status: 'DITERIMA',
        resolution_drive_link: 'https://drive.google.com/file/d/abc',
        responses: [],
        dispositions: [],
        attachments: [],
        status_logs: [{ status: 'DITERIMA', updated_by_name: 'Sistem ASMA' }],
      }),
      false
    );

    assert.equal(
      canMahasiswaDeleteAspiration({
        current_status: 'DITERIMA',
        responses: [],
        dispositions: [],
        attachments: [],
        status_logs: [
          { status: 'DITERIMA', updated_by_name: 'Sistem ASMA' },
          { status: 'DITERIMA', updated_by_name: 'Dr. Husni Teja Sukmana' },
        ],
      }),
      false
    );
  });
});
