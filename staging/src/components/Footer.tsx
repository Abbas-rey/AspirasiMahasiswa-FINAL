import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShieldCheck, Mail, Phone, MapPin, ExternalLink } from 'lucide-react';

export function Footer() {
  return (
    <footer id="kontak" className="border-t border-zinc-200 bg-white scroll-mt-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 lg:gap-12">
          {/* Col 1: Brand & Bio */}
          <div className="md:col-span-1 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-white border border-[#BFD8E3] flex items-center justify-center p-1 overflow-hidden">
                <Image
                  src="/logo.png"
                  alt="Logo ASMA"
                  width={32}
                  height={32}
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h3 className="font-semibold text-base text-zinc-900 leading-tight">ASMA UIN Jakarta</h3>
                <p className="text-xs text-zinc-500 font-medium">Sistem Aspirasi Mahasiswa</p>
              </div>
            </div>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Wadah resmi penyaluran kritik, saran, dan keluhan civitas akademika UIN Syarif Hidayatullah Jakarta kepada tingkat Jurusan, Fakultas, hingga Universitas dengan jaminan privasi dan transparansi pelacakan.
            </p>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F0F7FA] border border-[#BFD8E3] text-[#004A6B] text-xs font-medium">
              <ShieldCheck size={15} strokeWidth={1.5} className="text-[#004A6B]" />
              <span>Privasi terlindungi</span>
            </div>
          </div>

          {/* Col 2: Navigasi Cepat */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-zinc-900">Navigasi platform</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/" className="text-zinc-600 hover:text-[#004A6B] transition-colors">
                  Beranda
                </Link>
              </li>
              <li>
                <Link href="/#cara-kerja" className="text-zinc-600 hover:text-[#004A6B] transition-colors">
                  Cara kerja pelaporan
                </Link>
              </li>
              <li>
                <Link href="/#kategori" className="text-zinc-600 hover:text-[#004A6B] transition-colors">
                  Kategori aspirasi
                </Link>
              </li>
              <li>
                <Link href="/lacak" className="text-zinc-600 hover:text-[#004A6B] transition-colors">
                  Lacak status tiket
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-zinc-600 hover:text-[#004A6B] transition-colors">
                  Login civitas akademika
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Tingkat Penanganan */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-zinc-900">Tingkat penanganan</h4>
            <ul className="space-y-2 text-xs text-zinc-600">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
                <span>Program Studi / Jurusan</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#8CB9CC]" />
                <span>Fakultas (Dekanat & KTU)</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4D93B3]" />
                <span>Rektorat & Biro Universitas</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#004A6B]" />
                <span>Lembaga Penjaminan Mutu (LPM)</span>
              </li>
            </ul>
          </div>

          {/* Col 4: Kontak Akademik Kampus */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-zinc-900">Pusat bantuan akademik</h4>
            <div className="space-y-2.5 text-xs text-zinc-600">
              <div className="flex items-start gap-2">
                <MapPin size={15} strokeWidth={1.5} className="text-zinc-400 shrink-0 mt-0.5" />
                <span>Gedung Rektorat Lt. 1, Jl. Ir. H. Djuanda No. 95, Ciputat, Tangerang Selatan 15412</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail size={15} strokeWidth={1.5} className="text-zinc-400 shrink-0" />
                <a href="mailto:akademik@uinjkt.ac.id" className="hover:text-[#004A6B] transition-colors">
                  akademik@uinjkt.ac.id
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Phone size={15} strokeWidth={1.5} className="text-zinc-400 shrink-0" />
                <span>(021) 7401925 / PABX 1234</span>
              </div>
              <div className="pt-1">
                <a
                  href="https://uinjkt.ac.id"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#004A6B] hover:text-[#00364E] font-medium transition-colors"
                >
                  <span>Portal Resmi UIN Jakarta</span>
                  <ExternalLink size={14} strokeWidth={1.5} />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-zinc-100 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} UIN Syarif Hidayatullah Jakarta. Hak Cipta Dilindungi.</p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-zinc-500">
            <Link href="/privacy" className="hover:text-[#004A6B] transition-colors font-medium">
              Kebijakan Privasi
            </Link>
            <span aria-hidden="true" className="text-zinc-300">·</span>
            <Link href="/terms" className="hover:text-[#004A6B] transition-colors font-medium">
              Syarat &amp; Ketentuan
            </Link>
            <span aria-hidden="true" className="hidden sm:inline text-zinc-300">·</span>
            <span className="hidden sm:inline">Bagian Kemahasiswaan &amp; PUSTIPD</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
