import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck, Lock, EyeOff, Database, Trash2, Mail, ArrowLeft } from 'lucide-react';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Kebijakan Privasi',
  description:
    'Kebijakan privasi resmi ASMA FST UIN Jakarta mengenai perlindungan data pelapor, penyensoran mode anonim, cookie esensial, dan keamanan aspirasi.',
  alternates: {
    canonical: '/privacy',
  },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-zinc-900 flex flex-col">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 w-full flex-1 space-y-8">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#004A6B] hover:text-[#00364E] transition-colors mb-4"
          >
            <ArrowLeft size={14} strokeWidth={1.7} />
            <span>Kembali ke Beranda</span>
          </Link>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F0F7FA] border border-[#BFD8E3] text-[#004A6B] text-xs font-medium mb-3">
            <ShieldCheck size={14} strokeWidth={1.7} />
            <span>Dokumen Kepatuhan &amp; Perlindungan Data</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-950 tracking-tight">
            Kebijakan Privasi ASMA UIN Jakarta
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 mt-2 leading-relaxed">
            Kebijakan Privasi ini menjelaskan bagaimana Sistem Aspirasi Mahasiswa (ASMA) Fakultas Sains dan Teknologi UIN Syarif Hidayatullah Jakarta mengumpulkan, melindungi, memproses, dan menghapus data pengguna.
          </p>
        </div>

        <div className="space-y-4">
          <section className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-[#004A6B]">
              <Database size={18} strokeWidth={1.7} />
              <h2 className="text-base font-semibold text-zinc-950">1. Data yang Dikumpulkan</h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              Untuk keperluan verifikasi civitas akademika dan penyaluran aspirasi ke unit berwenang, sistem mencatat:
            </p>
            <ul className="list-disc pl-5 text-xs sm:text-sm text-zinc-600 space-y-1.5">
              <li>Identitas akun terdaftar: NIM/NIP/Username, nama lengkap, alamat email kampus, peran akun, serta ranah penugasan (khusus Akademisi).</li>
              <li>Konten aspirasi: judul, uraian laporan, tanggal dan waktu kejadian, kategori, unit tujuan (Jurusan, Fakultas, atau Universitas), lampiran bukti pendukung (PDF/JPG/PNG/WEBP), serta tautan Google Drive opsional.</li>
              <li>Metadata keamanan sesi: informasi perangkat ringkas dan alamat IP pada sesi login aktif untuk menegakkan batas maksimal 2 perangkat per akun.</li>
            </ul>
          </section>

          <section className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-[#004A6B]">
              <EyeOff size={18} strokeWidth={1.7} />
              <h2 className="text-base font-semibold text-zinc-950">2. Jaminan Privasi Mode Anonim</h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              Apabila mahasiswa memilih opsi <strong>Kirim Anonim</strong> saat mengajukan aspirasi, sistem melakukan penyensoran identitas langsung di lapisan backend API sebelum data dikirim ke antarmuka peninjau maupun halaman pelacakan publik. Nama, NIM, dan email pelapor tidak ditampilkan kepada peninjau Jurusan, Fakultas, Universitas, maupun publik.
            </p>
          </section>

          <section className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-[#004A6B]">
              <Lock size={18} strokeWidth={1.7} />
              <h2 className="text-base font-semibold text-zinc-950">3. Penggunaan Cookie &amp; Keamanan</h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              ASMA menggunakan cookie esensial <code className="font-mono text-zinc-900">asma_session</code> bertanda <code className="font-mono text-zinc-900">HttpOnly</code> dan token JWT terenkripsi untuk menjaga sesi masuk yang aman, serta <code className="font-mono text-zinc-900">localStorage</code> untuk mencatat status persetujuan cookie dan batas waktu ketidakaktifan sesi. Sistem tidak menggunakan cookie pelacakan iklan pihak ketiga.
            </p>
          </section>

          <section className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-[#004A6B]">
              <Trash2 size={18} strokeWidth={1.7} />
              <h2 className="text-base font-semibold text-zinc-950">4. Hak Akses, Penyimpanan &amp; Penghapusan</h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              Mahasiswa dapat memantau aspirasi miliknya melalui Dashboard Mahasiswa dan menghapus aspirasi yang belum diproses oleh pihak akademisi beserta pembersihan berkas lampiran terkait di server. Akses peninjauan oleh Akademisi dibatasi secara ketat berdasarkan ranah wewenang masing-masing (Jurusan, Fakultas, atau Universitas).
            </p>
          </section>

          <section className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-[#004A6B]">
              <Mail size={18} strokeWidth={1.7} />
              <h2 className="text-base font-semibold text-zinc-950">5. Kontak Pengelola</h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              Pertanyaan terkait privasi data atau permintaan peninjauan akun dapat disampaikan melalui email resmi{' '}
              <a href="mailto:akademik@uinjkt.ac.id" className="font-medium text-[#004A6B] hover:underline">
                akademik@uinjkt.ac.id
              </a>{' '}
              atau Bagian Kemahasiswaan FST UIN Syarif Hidayatullah Jakarta.
            </p>
          </section>
        </div>
      </div>

      <Footer />
    </div>
  );
}
