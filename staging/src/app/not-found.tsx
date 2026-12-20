import Link from 'next/link';
import { FileQuestion, Home, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="bg-white rounded-xl p-8 sm:p-10 border border-zinc-200 text-center max-w-md w-full">
        <div className="w-12 h-12 rounded-lg bg-[#F0F7FA] text-[#004A6B] border border-[#BFD8E3] flex items-center justify-center mx-auto mb-4">
          <FileQuestion size={22} strokeWidth={1.5} />
        </div>
        <span className="text-xs font-mono text-[#004A6B] block mb-1 font-medium">
          Galat 404
        </span>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
          Halaman Tidak Ditemukan
        </h1>
        <p className="text-xs text-zinc-600 mt-2 leading-relaxed max-w-sm mx-auto">
          Alamat yang Anda tuju tidak tersedia atau sudah dipindahkan. Periksa kembali tautan, atau lacak aspirasi Anda melalui kode tiket.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white text-xs font-semibold transition-colors"
          >
            <Home size={14} strokeWidth={1.5} />
            <span>Kembali ke beranda</span>
          </Link>
          <Link
            href="/lacak"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-medium transition-colors"
          >
            <Search size={14} strokeWidth={1.5} />
            <span>Lacak tiket aspirasi</span>
          </Link>
        </div>
      </div>
    </div>
  );
}