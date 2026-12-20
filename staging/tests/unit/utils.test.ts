import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateTicketCode,
  getDefaultPassword,
  validatePasswordRules,
  formatDate,
  formatDateTime,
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
