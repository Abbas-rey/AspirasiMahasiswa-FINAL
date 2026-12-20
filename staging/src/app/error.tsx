'use client';

import { useEffect } from 'react';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="bg-white rounded-xl p-8 sm:p-10 border border-zinc-200 text-center max-w-md w-full">
        <div className="w-12 h-12 rounded-lg bg-red-50 text-red-600 border border-red-200 flex items-center justify-center mx-auto mb-4">
          <AlertCircle size={22} strokeWidth={1.5} />
        </div>
        <span className="text-xs font-mono text-red-700 block mb-1 font-medium">
          Terjadi kesalahan
        </span>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
          Halaman Gagal Dimuat
        </h1>
        <p className="text-xs text-zinc-600 mt-2 leading-relaxed max-w-sm mx-auto">
          Sistem mengalami kendala saat memproses permintaan Anda. Data yang sudah tersimpan tetap aman. Coba muat ulang halaman ini.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white text-xs font-semibold transition-colors"
          >
            <RefreshCw size={14} strokeWidth={1.5} />
            <span>Muat ulang halaman</span>
          </button>
          <a
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-medium transition-colors"
          >
            <Home size={14} strokeWidth={1.5} />
            <span>Kembali ke beranda</span>
          </a>
        </div>
      </div>
    </div>
  );
}