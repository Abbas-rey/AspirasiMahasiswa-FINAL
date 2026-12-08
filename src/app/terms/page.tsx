import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText, CheckCircle2, ShieldAlert, ArrowRightLeft, ArrowLeft } from 'lucide-react';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Syarat & Ketentuan',
  description:
    'Syarat dan ketentuan penggunaan platform ASMA FST UIN Jakarta bagi Mahasiswa, Akademisi, Administrator, dan pengguna pelacakan publik.',
  alternates: {
    canonical: '/terms',
  },
};

export default function TermsOfServicePage() {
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
            <FileText size={14} strokeWidth={1.7} />
            <span>Ketentuan Penggunaan Layanan</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-950 tracking-tight">
            Syarat &amp; Ketentuan Layanan ASMA
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 mt-2 leading-relaxed">
            Dengan mengakses atau menggunakan Sistem Aspirasi Mahasiswa (ASMA) UIN Syarif Hidayatullah Jakarta, pengguna menyetujui ketentuan penggunaan layanan di bawah ini.
          </p>
        </div>

        <div className="space-y-4">
          <section className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-[#004A6B]">
              <CheckCircle2 size={18} strokeWidth={1.7} />
              <h2 className="text-base font-semibold text-zinc-950">1. Ruang Lingkup Layanan &amp; Hak Akses</h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              Platform ini ditujukan bagi civitas akademika UIN Syarif Hidayatullah Jakarta untuk menyampaikan aspirasi, saran, dan pengaduan terkait akademik, dosen, fasilitas, administrasi, serta sarana prasarana kampus. Fitur pelacakan kode tiket di <code className="font-mono text-zinc-900">/lacak</code> terbuka bagi publik tanpa perlu login.
            </p>
          </section>

          <section className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-[#004A6B]">
              <ShieldAlert size={18} strokeWidth={1.7} />
              <h2 className="text-base font-semibold text-zinc-950">2. Etika Penyampaian &amp; Tanggung Jawab Konten</h2>
            </div>
            <ul className="list-disc pl-5 text-xs sm:text-sm text-zinc-600 space-y-1.5">
              <li>Pelapor wajib menyampaikan informasi yang faktual, objektif, konstruktif, dan bebas dari fitnah, ujaran kebencian, atau konten melanggar hukum.</li>
              <li>Lampiran berkas dibatasi maksimal 5 file per fase (ukuran maksimal 10 MB per file) dalam format PDF, JPG, JPEG, PNG, atau WEBP yang valid.</li>
              <li>Pengguna wajib menjaga kerahasiaan kata sandi masing-masing dan segera mengganti kata sandi default saat login pertama kali.</li>
            </ul>
          </section>

          <section className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-[#004A6B]">
              <ArrowRightLeft size={18} strokeWidth={1.7} />
              <h2 className="text-base font-semibold text-zinc-950">3. Peninjauan, Disposisi &amp; Pembatasan Sesi</h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              Setiap laporan ditangani oleh pejabat/akademisi sesuai ranah Jurusan, Fakultas, atau Universitas. Apabila laporan masuk ke ranah yang kurang tepat, akademisi berwenang mengalihkan (<em>oper/disposisi</em>) aspirasi tersebut ke unit terkait disertai catatan alasan resmi. Demi keamanan akun, 1 akun dibatasi aktif maksimal pada 2 perangkat secara bersamaan.
            </p>
          </section>

          <section className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-2.5">
            <h2 className="text-base font-semibold text-zinc-950">4. Perubahan Ketentuan</h2>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              Pengelola sistem ASMA bersama Bagian Kemahasiswaan &amp; PUSTIPD berhak memperbarui syarat dan ketentuan ini sewaktu-waktu guna menyesuaikan kebijakan akademik dan keamanan informasi universitas. Untuk pertanyaan lebih lanjut, lihat juga{' '}
              <Link href="/privacy" className="font-medium text-[#004A6B] hover:underline">
                Kebijakan Privasi
              </Link>
              .
            </p>
          </section>
        </div>
      </div>

      <Footer />
    </div>
  );
}
