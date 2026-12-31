'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  FileSearch,
  AlertCircle,
  Calendar,
  FileText,
  ExternalLink,
  Link as LinkIcon,
} from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { Timeline } from '@/components/Timeline';
import { PublicAspirationBoard } from '@/components/PublicAspirationBoard';
import { TARGET_LEVEL_LABELS } from '@/lib/constants';
import { formatDateTime } from '@/lib/utils';
import { Footer } from '@/components/Footer';

function LacakStatusContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get('code') || '';

  const [ticketCode, setTicketCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [aspiration, setAspiration] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (initialCode) {
      searchTicket(initialCode);
    }
    return () => {
      abortRef.current?.abort();
    };
  }, [initialCode]);

  const searchTicket = async (code: string) => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    setAspiration(null);

    try {
      const res = await fetch(`/api/aspirations/track/${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Tiket aspirasi tidak ditemukan.');
      }
      setAspiration(data.aspiration);
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setError(err.message || 'Gagal mencari kode tiket.');
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    searchTicket(ticketCode);
  };

  const trackFromBoard = (code: string) => {
    setTicketCode(code);
    searchTicket(code);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  const targetMeta = aspiration
    ? TARGET_LEVEL_LABELS[aspiration.target_level as keyof typeof TARGET_LEVEL_LABELS]
    : null;

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 w-full">
        {/* Header */}
        <div className="border border-zinc-200 bg-white rounded-xl p-6 mb-6">
          <span className="text-xs font-mono text-[#004A6B] block mb-1 font-medium">
            Pelacakan terbuka
          </span>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
            Lacak Status Aspirasi
          </h1>
          <p className="text-sm text-zinc-700 mt-1 max-w-xl font-normal">
            Pantau transparansi penanganan laporan Anda di lingkungan UIN Syarif Hidayatullah Jakarta menggunakan kode tiket resmi.
          </p>
        </div>

        {/* Search Input Box */}
        <div className="bg-white rounded-xl p-4 border border-zinc-200 mb-6">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-center gap-2.5">
            <div className="relative flex-1 w-full">
              <FileSearch size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <label htmlFor="lacak-code" className="sr-only">Kode tiket aspirasi</label>
              <input
                id="lacak-code"
                type="text"
                value={ticketCode}
                onChange={(e) => setTicketCode(e.target.value)}
                placeholder="Contoh: ASP-2026-004812"
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-zinc-300 text-xs font-mono font-medium uppercase tracking-wide text-zinc-900 placeholder:normal-case placeholder:font-sans placeholder:tracking-normal placeholder:text-zinc-400 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !ticketCode.trim()}
              className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white text-xs font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 shrink-0"
            >
              {loading ? (
                <span>Mencari</span>
              ) : (
                <>
                  <Search size={14} strokeWidth={1.5} />
                  <span>Lacak tiket</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="bg-white rounded-xl p-6 border border-zinc-200 space-y-4">
            <div className="h-4 bg-zinc-100 rounded w-1/3" />
            <div className="h-6 bg-zinc-100 rounded w-2/3" />
            <div className="h-20 bg-zinc-100 rounded" />
            <div className="h-4 bg-zinc-100 rounded w-1/2" />
          </div>
        )}

        {/* Error message */}
        {error && (
          <div role="alert" className="mb-6 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs flex items-center gap-2">
            <AlertCircle size={15} strokeWidth={1.5} className="shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Result Card */}
        {aspiration && (
          <div className="bg-white rounded-xl p-6 border border-zinc-200 space-y-5 overflow-hidden">
            {/* Header info */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-4 border-b border-zinc-200">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-semibold text-[#004A6B] bg-[#F0F7FA] px-2 py-0.5 rounded border border-[#BFD8E3]">
                  {aspiration.ticket_code}
                </span>
                <span className="text-xs text-zinc-700 px-2 py-0.5 rounded border border-zinc-200 bg-zinc-50 font-medium">
                  {targetMeta?.label || aspiration.target_level}
                </span>
                <span className="text-xs text-zinc-700 px-2 py-0.5 rounded bg-zinc-50 border border-zinc-200 font-medium">
                  {aspiration.category?.category_name}
                </span>
              </div>
              <StatusBadge status={aspiration.current_status} size="md" />
            </div>

            {/* Title */}
            <div>
              <h2 className="text-lg font-semibold text-zinc-950 leading-snug break-words [overflow-wrap:anywhere]">
                {aspiration.title}
              </h2>
              <div className="mt-2 flex items-center gap-1.5 text-xs text-zinc-500 font-mono">
                <Calendar size={13} strokeWidth={1.5} className="text-zinc-400" />
                <span>Diajukan pada {formatDateTime(aspiration.created_at)}</span>
              </div>
            </div>

            {/* Description */}
            <div className="p-4 rounded-lg bg-zinc-50 border border-zinc-200 text-xs text-zinc-800 leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
              {aspiration.description}
            </div>

            {/* Lampiran Bukti */}
            {aspiration.attachments && aspiration.attachments.filter((a: any) => a.kind !== 'RESOLUTION').length > 0 && (
              <div>
                <span className="text-xs font-mono text-zinc-500 block mb-2">
                  Lampiran bukti ({aspiration.attachments.filter((a: any) => a.kind !== 'RESOLUTION').length} berkas)
                </span>
                <div className="flex flex-wrap gap-2">
                  {aspiration.attachments
                    .filter((a: any) => a.kind !== 'RESOLUTION')
                    .map((att: any) => (
                      <a
                        key={att.id}
                        href={att.file_path}
                        target="_blank"
                        rel="noopener noreferrer"
                        download={att.file_name}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-medium border border-zinc-200 transition-colors"
                      >
                        <FileText size={13} strokeWidth={1.5} />
                        <span className="max-w-[200px] truncate">{att.file_name}</span>
                        <ExternalLink size={11} strokeWidth={1.5} className="text-zinc-400" />
                      </a>
                    ))}
                </div>
              </div>
            )}

            {/* Google Drive Link */}
            {aspiration.drive_link && (
              <div>
                <span className="text-xs font-mono text-zinc-500 block mb-2">
                  Tautan bukti Google Drive / Cloud
                </span>
                <a
                  href={aspiration.drive_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-50 hover:bg-zinc-100 text-zinc-900 text-xs font-medium border border-zinc-200 transition-colors group"
                >
                  <LinkIcon size={13} strokeWidth={1.5} className="text-zinc-500 group-hover:text-zinc-950" />
                  <span className="max-w-[260px] sm:max-w-md truncate">{aspiration.drive_link}</span>
                  <ExternalLink size={11} strokeWidth={1.5} className="text-zinc-400" />
                </a>
              </div>
            )}

            {/* Bukti Penyelesaian Resmi */}
            {((aspiration.attachments && aspiration.attachments.some((a: any) => a.kind === 'RESOLUTION')) ||
              aspiration.resolution_drive_link) && (
              <div className="p-4 rounded-lg bg-[#F0F7FA]/60 border border-[#BFD8E3] space-y-3">
                <span className="text-xs font-mono font-semibold text-[#004A6B] block">
                  Bukti penyelesaian resmi
                </span>
                {aspiration.attachments &&
                  aspiration.attachments.filter((a: any) => a.kind === 'RESOLUTION').length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {aspiration.attachments
                        .filter((a: any) => a.kind === 'RESOLUTION')
                        .map((att: any) => {
                          const isImage = att.file_type?.startsWith('image/');
                          return (
                            <a
                              key={att.id}
                              href={att.file_path}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={att.file_name}
                              className="rounded-lg bg-white border border-[#BFD8E3] hover:border-[#004A6B] overflow-hidden flex flex-col transition-colors"
                            >
                              {isImage && (
                                <div className="h-28 bg-zinc-50 border-b border-zinc-100 overflow-hidden">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={att.file_path}
                                    alt={att.file_name}
                                    loading="lazy"
                                    decoding="async"
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              )}
                              <div className="p-2.5 flex items-center justify-between gap-2 text-xs">
                                <span className="font-medium text-zinc-900 truncate">{att.file_name}</span>
                                <ExternalLink size={12} strokeWidth={1.5} className="text-[#004A6B] shrink-0" />
                              </div>
                            </a>
                          );
                        })}
                    </div>
                  )}

                {aspiration.resolution_drive_link && (
                  <a
                    href={aspiration.resolution_drive_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white hover:bg-zinc-50 text-[#004A6B] text-xs font-medium border border-[#BFD8E3] transition-colors"
                  >
                    <LinkIcon size={13} strokeWidth={1.5} />
                    <span className="max-w-[260px] sm:max-w-md truncate">{aspiration.resolution_drive_link}</span>
                    <ExternalLink size={11} strokeWidth={1.5} />
                  </a>
                )}
              </div>
            )}

            {/* Timeline */}
            <div className="pt-4 border-t border-zinc-200">
              <span className="text-xs font-mono text-zinc-500 block mb-4">
                Perjalanan progres penanganan
              </span>
              <Timeline
                logs={aspiration.status_logs || []}
                responses={aspiration.responses || []}
                dispositions={aspiration.dispositions || []}
                currentStatus={aspiration.current_status}
              />
            </div>
          </div>
        )}

        <PublicAspirationBoard onTrack={trackFromBoard} />
      </div>

      <Footer />
    </div>
  );
}

export default function LacakStatusPage() {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto px-4 py-16 text-center text-xs font-mono text-zinc-400">Memuat halaman pelacakan</div>}>
      <LacakStatusContent />
    </Suspense>
  );
}
