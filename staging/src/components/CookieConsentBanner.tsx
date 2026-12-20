'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cookie, X } from 'lucide-react';

const CONSENT_STORAGE_KEY = 'asma_cookie_consent';

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!saved) {
        setVisible(true);
      }
    } catch {
      setVisible(false);
    }
  }, []);

  const handleDecision = (choice: 'accepted' | 'essential') => {
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    } catch {
      // Ignore storage failures in strict private browsing modes
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Persetujuan Cookie"
      data-cookie-consent="true"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md z-50 rounded-2xl bg-white border border-zinc-200 shadow-lg p-4 sm:p-5 text-zinc-800"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-[#F0F7FA] border border-[#BFD8E3] flex items-center justify-center shrink-0 text-[#004A6B]">
          <Cookie size={18} strokeWidth={1.7} aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-xs sm:text-sm font-semibold text-zinc-950">
              Penggunaan Cookie Esensial ASMA
            </h2>
            <button
              type="button"
              onClick={() => handleDecision('essential')}
              aria-label="Tutup pemberitahuan cookie"
              className="text-zinc-400 hover:text-zinc-700 transition-colors p-0.5 rounded"
            >
              <X size={15} strokeWidth={1.7} />
            </button>
          </div>
          <p className="text-xs text-zinc-600 leading-relaxed">
            Situs ini menggunakan cookie sesi esensial (<code className="font-mono text-zinc-800">asma_session</code>) untuk menjaga keamanan autentikasi dan preferensi sistem. Lihat{' '}
            <Link
              href="/privacy"
              className="font-medium text-[#004A6B] hover:underline"
            >
              Kebijakan Privasi
            </Link>{' '}
            untuk detail lengkap.
          </p>
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleDecision('essential')}
              className="px-3 py-1.5 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 transition-colors"
            >
              Hanya Esensial
            </button>
            <button
              type="button"
              onClick={() => handleDecision('accepted')}
              className="px-3.5 py-1.5 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white text-xs font-semibold transition-colors"
            >
              Terima Cookie
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
