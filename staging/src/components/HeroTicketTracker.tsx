'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Search, Send } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { Timeline } from '@/components/Timeline';
import { TARGET_LEVEL_LABELS } from '@/lib/constants';

export function HeroTicketTracker() {
  const [trackCode, setTrackCode] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackResult, setTrackResult] = useState<any | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = trackCode.trim().toUpperCase();
    if (!trimmed) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setTrackingLoading(true);
    setTrackError(null);
    setTrackResult(null);

    try {
      const res = await fetch(`/api/aspirations/track/${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Tiket aspirasi tidak ditemukan');
      }
      setTrackResult(data.aspiration);
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setTrackError(err.message || 'Gagal mencari kode tiket aspirasi');
    } finally {
      if (abortRef.current === controller) {
        setTrackingLoading(false);
      }
    }
  };

  return (
    <div className="space-y-3">
      <form
        onSubmit={handleTrackSubmit}
        className="p-2 bg-white border border-zinc-300 rounded-2xl shadow-sm flex flex-col sm:flex-row items-center gap-2 max-w-lg focus-within:border-[#004A6B] focus-within:ring-2 focus-within:ring-[#004A6B]/20 transition-colors"
      >
        <div className="relative flex-1 w-full">
          <label htmlFor="hero-track-code" className="sr-only">
            Kode tiket aspirasi
          </label>
          <Search size={16} strokeWidth={1.5} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            id="hero-track-code"
            name="ticketCode"
            type="text"
            value={trackCode}
            onChange={(e) => setTrackCode(e.target.value)}
            placeholder="Contoh: ASP-2026-004812"
            aria-label="Masukkan kode tiket aspirasi"
            title="Masukkan kode tiket aspirasi"
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm font-mono font-medium uppercase tracking-wide text-zinc-900 placeholder:normal-case placeholder:font-sans placeholder:tracking-normal placeholder:text-zinc-400 focus:outline-none rounded-lg"
          />
        </div>
        <button
          type="submit"
          disabled={trackingLoading || !trackCode.trim()}
          className="w-full sm:w-auto px-5 py-2 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white font-semibold text-xs sm:text-sm transition-colors disabled:opacity-50 shrink-0"
        >
          {trackingLoading ? 'Mencari' : 'Lacak status'}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
        <Link
          href="/ajukan"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F0F7FA] hover:bg-[#E0EFF5] text-[#004A6B] border border-[#BFD8E3] font-semibold transition-colors"
        >
          <Send size={14} strokeWidth={1.5} />
          <span>Ajukan aspirasi baru</span>
        </Link>
        <span className="text-zinc-500">Tersedia mode transparan dan anonim</span>
      </div>

      {trackError && (
        <div role="alert" className="max-w-lg p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2.5 text-red-900 text-xs">
          <AlertCircle size={16} strokeWidth={1.5} className="shrink-0 text-red-600" />
          <span>{trackError}</span>
        </div>
      )}

      {trackResult && (
        <div className="mt-4 bg-white rounded-2xl p-5 border border-zinc-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-4 border-b border-zinc-100">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xs font-semibold text-zinc-700 bg-zinc-100 px-2 py-0.5 rounded-md">
                  {trackResult.ticket_code}
                </span>
                <span className="text-xs text-zinc-500 font-medium">
                  {TARGET_LEVEL_LABELS[trackResult.target_level as keyof typeof TARGET_LEVEL_LABELS]?.label}
                </span>
              </div>
              <h3 className="text-base font-semibold text-zinc-900 break-words [overflow-wrap:anywhere]">
                {trackResult.title}
              </h3>
            </div>
            <StatusBadge status={trackResult.current_status} size="sm" />
          </div>

          <p className="text-xs text-zinc-700 leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
            {trackResult.description}
          </p>

          <div className="pt-3 border-t border-zinc-100">
            <h4 className="text-xs font-semibold text-zinc-700 mb-3">
              Perjalanan tindak lanjut tiket
            </h4>
            <Timeline
              logs={trackResult.status_logs}
              responses={trackResult.responses}
              dispositions={trackResult.dispositions || []}
              currentStatus={trackResult.current_status}
            />
          </div>
        </div>
      )}
    </div>
  );
}
