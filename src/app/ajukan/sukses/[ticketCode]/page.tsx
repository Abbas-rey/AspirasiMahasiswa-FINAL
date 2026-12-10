'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  CheckCircle2,
  Copy,
  Check,
  LayoutDashboard,
  Search,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { TARGET_LEVEL_LABELS } from '@/lib/constants';

const TICKET_CODE_REGEX = /^ASP-\d{4}-[A-Z0-9]{4,10}$/;
const LAST_SUBMITTED_STORAGE_KEY = 'asma_last_submitted_aspiration';

export default function AjukanSuksesPage() {
  const params = useParams();
  const rawParam = Array.isArray(params?.ticketCode)
    ? params.ticketCode[0]
    : params?.ticketCode || '';
  const ticketCode = (() => {
    try {
      return decodeURIComponent(String(rawParam)).trim().toUpperCase();
    } catch {
      return String(rawParam).trim().toUpperCase();
    }
  })();

  const isValidTicketCode = TICKET_CODE_REGEX.test(ticketCode);

  const [copied, setCopied] = useState(false);
  const [aspiration, setAspiration] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!isValidTicketCode) {
      setAspiration(null);
      setFetchError('Kode tiket aspirasi tidak valid atau tidak ditemukan pada URL.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setFetchError(null);

    let cachedAspiration: any | null = null;
    try {
      const cachedRaw = sessionStorage.getItem(LAST_SUBMITTED_STORAGE_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (parsed?.ticket_code?.toUpperCase() === ticketCode) {
          cachedAspiration = parsed;
        }
      }
    } catch {
      cachedAspiration = null;
    }

    const encodedCode = encodeURIComponent(ticketCode);

    try {
      let resolved: any | null = null;

      const trackRes = await fetch(`/api/aspirations/track/${encodedCode}`);
      if (trackRes.ok) {
        const trackData = await trackRes.json();
        if (trackData?.aspiration) {
          resolved = trackData.aspiration;
        }
      }

      if (!resolved) {
        const detailRes = await fetch(`/api/aspirations/${encodedCode}`);
        if (detailRes.ok) {
          const detailData = await detailRes.json();
          if (detailData?.aspiration) {
            resolved = detailData.aspiration;
          }
        }
      }

      if (!resolved && cachedAspiration) {
        resolved = cachedAspiration;
      }

      if (!resolved) {
        throw new Error('Gagal memuat ringkasan tiket.');
      }

      setAspiration(resolved);
    } catch (err) {
      console.error(err);
      if (cachedAspiration) {
        setAspiration(cachedAspiration);
      } else {
        setFetchError(
          'Ringkasan tiket gagal dimuat. Kode tiket di atas tetap valid dan tersimpan di sistem.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, [ticketCode, isValidTicketCode]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleCopy = async () => {
    if (!isValidTicketCode) return;
    try {
      await navigator.clipboard.writeText(ticketCode);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = ticketCode;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const attachmentCount = Array.isArray(aspiration?.attachments)
    ? aspiration.attachments.length
    : 0;
  const hasDriveLink = Boolean(aspiration?.drive_link);

  const proofSummary = (() => {
    if (attachmentCount > 0 && hasDriveLink) {
      return `${attachmentCount} berkas + tautan Drive`;
    }
    if (attachmentCount > 0) {
      return `${attachmentCount} berkas terunggah`;
    }
    if (hasDriveLink) {
      return 'Tautan Google Drive';
    }
    return 'Tidak ada lampiran';
  })();

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-zinc-200 text-center">
        {/* Success Icon */}
        <div
          className={`w-12 h-12 rounded-lg border flex items-center justify-center mx-auto mb-4 ${
            isValidTicketCode
              ? 'bg-[#F0F7FA] text-[#004A6B] border-[#BFD8E3]'
              : 'bg-red-50 text-red-600 border-red-200'
          }`}
        >
          {isValidTicketCode ? (
            <CheckCircle2 size={22} strokeWidth={1.5} />
          ) : (
            <AlertCircle size={22} strokeWidth={1.5} />
          )}
        </div>

        {/* Heading */}
        <span className="text-xs font-mono text-[#004A6B] block mb-1 font-medium">
          {isValidTicketCode ? 'Pengajuan berhasil' : 'Kode tiket bermasalah'}
        </span>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
          {isValidTicketCode ? 'Aspirasi Anda Telah Diterima' : 'Kode Tiket Tidak Valid'}
        </h1>
        <p className="text-xs text-zinc-600 mt-1 max-w-sm mx-auto leading-relaxed">
          {isValidTicketCode
            ? 'Laporan telah masuk ke sistem ASMA dan diteruskan kepada unit terkait untuk diverifikasi dan ditindaklanjuti.'
            : 'Tautan halaman konfirmasi tidak memuat kode tiket yang sah. Periksa daftar laporan Anda di Dasbor Mahasiswa.'}
        </p>

        {/* Ticket Code Box */}
        {isValidTicketCode && (
          <div className="my-6 p-5 rounded-lg bg-[#F0F7FA] border border-[#BFD8E3] max-w-md mx-auto">
            <span className="text-xs font-mono text-[#004A6B] block mb-2 font-medium">
              Kode pelacakan tiket
            </span>
            <div className="flex items-center justify-center gap-2.5">
              <span className="font-mono text-xl sm:text-2xl font-semibold text-[#004A6B] tracking-wide">
                {ticketCode}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                title="Salin kode tiket"
                aria-label={copied ? 'Kode tiket tersalin' : 'Salin kode tiket'}
                className="p-1.5 rounded-md bg-white border border-[#BFD8E3] hover:bg-[#E0EFF5] text-[#004A6B] transition-colors"
              >
                {copied ? (
                  <Check size={14} strokeWidth={1.5} className="text-emerald-700" />
                ) : (
                  <Copy size={14} strokeWidth={1.5} />
                )}
              </button>
            </div>
            <p className="text-xs text-zinc-600 mt-2 font-mono" role="status" aria-live="polite">
              {copied
                ? 'Kode tiket tersalin ke clipboard'
                : 'Simpan kode ini untuk melacak status penanganan'}
            </p>
          </div>
        )}

        {/* Short Summary Card */}
        {loading ? (
          <div className="p-4 rounded-lg bg-zinc-50 border border-zinc-200 my-6 max-w-md mx-auto space-y-2.5">
            <div className="h-3 bg-zinc-200 rounded w-3/4 mx-auto" />
            <div className="h-3 bg-zinc-200 rounded w-1/2 mx-auto" />
            <div className="h-3 bg-zinc-200 rounded w-2/3 mx-auto" />
          </div>
        ) : fetchError ? (
          <div
            role="alert"
            className="p-4 rounded-lg bg-red-50 border border-red-200 my-6 max-w-md mx-auto text-xs text-red-900 space-y-2.5"
          >
            <div className="flex items-start gap-2 text-left">
              <AlertCircle size={15} strokeWidth={1.5} className="shrink-0 text-red-600 mt-0.5" />
              <span>{fetchError}</span>
            </div>
            {isValidTicketCode && (
              <button
                type="button"
                onClick={loadDetail}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#004A6B] text-white text-xs font-medium hover:bg-[#00364E] transition-colors"
              >
                <RefreshCw size={12} strokeWidth={1.5} />
                <span>Muat ulang ringkasan</span>
              </button>
            )}
          </div>
        ) : (
          aspiration && (
            <div className="text-left p-4 rounded-lg bg-zinc-50 border border-zinc-200 mb-6 max-w-md mx-auto text-xs space-y-2.5">
              <div className="flex justify-between items-center pb-2 border-b border-zinc-200">
                <span className="text-zinc-500">Status saat ini</span>
                <StatusBadge status={aspiration.current_status} size="sm" />
              </div>
              <div className="flex justify-between items-start gap-3">
                <span className="text-zinc-500 shrink-0">Judul laporan</span>
                <span className="font-medium text-zinc-950 text-right break-words max-w-[240px]">
                  {aspiration.title}
                </span>
              </div>
              {aspiration.category?.category_name && (
                <div className="flex justify-between items-center gap-3">
                  <span className="text-zinc-500 shrink-0">Kategori</span>
                  <span className="font-medium text-zinc-900 text-right">
                    {aspiration.category.category_name}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center gap-3">
                <span className="text-zinc-500 shrink-0">Tingkat tujuan</span>
                <span className="font-medium text-zinc-900 text-right">
                  {TARGET_LEVEL_LABELS[aspiration.target_level as keyof typeof TARGET_LEVEL_LABELS]
                    ?.label || aspiration.target_level}
                </span>
              </div>
              <div className="flex justify-between items-center gap-3">
                <span className="text-zinc-500 shrink-0">Mode privasi</span>
                <span className="font-medium text-zinc-900 text-right">
                  {aspiration.is_anonymous
                    ? 'Anonim (Privasi 100%)'
                    : 'Transparan (Identitas Resmi)'}
                </span>
              </div>
              <div className="flex justify-between items-center gap-3">
                <span className="text-zinc-500 shrink-0">Bukti pendukung</span>
                <span className="font-medium text-zinc-900 text-right">{proofSummary}</span>
              </div>
            </div>
          )
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <Link
            href="/dashboard/mahasiswa"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white text-xs font-semibold transition-colors"
          >
            <LayoutDashboard size={14} strokeWidth={1.5} />
            <span>Kembali ke dasbor</span>
          </Link>
          {isValidTicketCode && (
            <Link
              href={`/lacak?code=${encodeURIComponent(ticketCode)}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-zinc-300 bg-white hover:bg-[#F0F7FA] text-[#004A6B] hover:border-[#004A6B] text-xs font-semibold transition-colors"
            >
              <Search size={14} strokeWidth={1.5} />
              <span>Lacak progres tiket</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
