import React from 'react';
import Link from 'next/link';
import {
  KeyRound,
  ChevronDown,
  GraduationCap,
  Users,
  ArrowRight,
} from 'lucide-react';

export function HeroLoginGuide() {
  return (
    <details className="group max-w-lg rounded-xl border border-[#BFD8E3] bg-[#F0F7FA]/75 transition-colors open:bg-white open:shadow-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 select-none rounded-xl hover:bg-[#E0EFF5]/60 group-open:rounded-b-none group-open:bg-[#F0F7FA]/75 transition-colors [&::-webkit-details-marker]:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-white border border-[#BFD8E3] text-[#004A6B] flex items-center justify-center shrink-0">
            <KeyRound size={15} strokeWidth={1.5} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-zinc-900">
              Bisa langsung login pakai NIM / NIP
            </p>
            <p className="text-xs text-zinc-600 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span>Password default:</span>
              <code className="font-mono text-[11px] font-semibold text-[#004A6B] bg-white px-1.5 py-0.5 rounded border border-[#BFD8E3]">
                Uin&lt;NIM/NIP&gt;
              </code>
              <span className="text-[#004A6B] font-medium group-open:hidden">· Lihat contoh</span>
              <span className="text-[#004A6B] font-medium hidden group-open:inline">· Sembunyikan</span>
            </p>
          </div>
        </div>
        <ChevronDown
          size={16}
          strokeWidth={1.5}
          aria-hidden="true"
          className="text-[#004A6B] shrink-0 transition-transform duration-200 group-open:rotate-180"
        />
      </summary>

      <div className="px-3.5 pb-3.5 pt-3 border-t border-[#BFD8E3]/70 space-y-3 text-xs">
        <p className="text-zinc-600 leading-relaxed">
          Civitas FST UIN Jakarta dapat langsung masuk menggunakan NIM (Mahasiswa) atau NIP (Dosen/Staf) dengan password awal berupa{' '}
          <code className="font-mono font-semibold text-zinc-900 bg-zinc-100 px-1 py-0.5 rounded">
            Uin
          </code>{' '}
          diikuti langsung nomor NIM/NIP tanpa spasi.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="rounded-lg border border-zinc-200 bg-zinc-50/80 p-2.5">
            <div className="flex items-center gap-1.5 text-zinc-900 font-semibold text-xs">
              <GraduationCap size={14} strokeWidth={1.5} aria-hidden="true" className="text-[#004A6B] shrink-0" />
              <span>Mahasiswa (NIM)</span>
            </div>
            <dl className="mt-2 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-[11px] text-zinc-600 shrink-0">NIM</dt>
                <dd>
                  <code className="font-mono text-[11px] font-semibold text-zinc-900 break-all">
                    1251420044
                  </code>
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-[11px] text-zinc-600 shrink-0">Password</dt>
                <dd>
                  <code className="font-mono text-[11px] font-semibold text-[#004A6B] break-all">
                    Uin1251420044
                  </code>
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-zinc-50/80 p-2.5">
            <div className="flex items-center gap-1.5 text-zinc-900 font-semibold text-xs">
              <Users size={14} strokeWidth={1.5} aria-hidden="true" className="text-[#004A6B] shrink-0" />
              <span>Dosen / Staf (NIP)</span>
            </div>
            <dl className="mt-2 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-[11px] text-zinc-600 shrink-0">NIP</dt>
                <dd>
                  <code className="font-mono text-[11px] font-semibold text-zinc-900 break-all">
                    198503152010121002
                  </code>
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-[11px] text-zinc-600 shrink-0">Password</dt>
                <dd>
                  <code className="font-mono text-[11px] font-semibold text-[#004A6B] break-all">
                    Uin198503152010121002
                  </code>
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-100">
          <p className="text-[11px] text-zinc-600">
            Disarankan ganti password setelah login pertama.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white font-semibold text-xs transition-colors shrink-0"
          >
            <span>Masuk sekarang</span>
            <ArrowRight size={13} strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </details>
  );
}
