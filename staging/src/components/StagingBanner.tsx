'use client';

import Link from 'next/link';
import { FlaskConical, Activity } from 'lucide-react';

export function StagingBanner() {
  return (
    <div
      role="status"
      aria-label="Informasi Lingkungan Staging"
      className="w-full bg-amber-500 text-slate-950 border-b border-amber-600/40 text-xs sm:text-sm font-medium"
    >
      <div className="max-w-7xl mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            <strong>LINGKUNGAN STAGING &amp; UAT</strong> — Khusus pengujian aplikasi. Data di sini terpisah dari Production.
          </span>
        </div>
        <Link
          href="/api/health"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950/10 hover:bg-slate-950/20 transition-colors text-xs font-mono"
        >
          <Activity className="w-3.5 h-3.5" aria-hidden="true" />
          Health Check
        </Link>
      </div>
    </div>
  );
}
