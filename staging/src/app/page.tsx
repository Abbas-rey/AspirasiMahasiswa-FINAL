'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Send,
  Search,
  CheckCircle2,
  EyeOff,
  UserCheck,
  GraduationCap,
  Users,
  Building2,
  FileText,
  Wrench,
  HelpCircle,
  ChevronRight,
  AlertCircle,
  Check,
} from 'lucide-react';
import { Footer } from '@/components/Footer';
import { StatusBadge } from '@/components/StatusBadge';
import { Timeline } from '@/components/Timeline';
import { LiveStats } from '@/components/LiveStats';
import { HeroLoginGuide } from '@/components/HeroLoginGuide';
import { Reveal } from '@/components/Reveal';
import { TARGET_LEVEL_LABELS } from '@/lib/constants';

export default function LandingPage() {
  const [trackCode, setTrackCode] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackResult, setTrackResult] = useState<any | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackCode.trim()) return;

    setTrackingLoading(true);
    setTrackError(null);
    setTrackResult(null);

    try {
      const res = await fetch(`/api/aspirations/track/${encodeURIComponent(trackCode.trim().toUpperCase())}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Tiket aspirasi tidak ditemukan');
      }
      setTrackResult(data.aspiration);
    } catch (err: any) {
      setTrackError(err.message || 'Gagal mencari kode tiket aspirasi');
    } finally {
      setTrackingLoading(false);
    }
  };

  const categories = [
    {
      id: 'akademik',
      name: 'Akademik',
      icon: GraduationCap,
      description: 'Kurikulum, pengisian KRS, jadwal perkuliahan, dan pelaksanaan ujian semester.',
    },
    {
      id: 'dosen',
      name: 'Dosen',
      icon: Users,
      description: 'Pelayanan pengajaran, kedisiplinan jam kuliah, bimbingan akademik dan tugas akhir.',
    },
    {
      id: 'fasilitas',
      name: 'Fasilitas',
      icon: Building2,
      description: 'Pendingin ruangan (AC), proyektor, kelayakan ruang kelas, dan perangkat lab komputer.',
    },
    {
      id: 'administrasi',
      name: 'Administrasi',
      icon: FileText,
      description: 'Pelayanan tata usaha (TU), legalisir, surat pengantar, transkrip nilai, dan ijazah.',
    },
    {
      id: 'sarpras',
      name: 'Sarana Prasarana',
      icon: Wrench,
      description: 'Musholla, toilet, ketertiban area parkir kendaraan, kebersihan dan fasilitas umum.',
    },
    {
      id: 'lainnya',
      name: 'Lainnya',
      icon: HelpCircle,
      description: 'Kritik membangun, aspirasi kegiatan kemahasiswaan, dan masukan umum seputar kampus.',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Tulis',
      desc: 'Sampaikan aspirasi dengan memilih tingkat tujuan (Jurusan, Fakultas, atau Universitas) serta kategori yang relevan.',
    },
    {
      num: '02',
      title: 'Kirim',
      desc: 'Pilih mode kenyamanan Anda: pakai identitas resmi atau anonim total. Unggah bukti pendukung jika diperlukan.',
    },
    {
      num: '03',
      title: 'Pantau',
      desc: 'Terima kode tiket resmi (ASP-2026-XXXXXX). Pantau setiap tahap penanganan dan tanggapan akademisi secara langsung.',
    },
  ];

  return (
    <div className="min-h-screen bg-paper text-zinc-900 flex flex-col">
      {/* 1. HERO SECTION */}
      <section id="beranda" className="min-h-[calc(100vh-5rem)] flex items-center py-12 md:py-16 border-b border-zinc-100 scroll-mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Column: Headline, Description, Quick Action Box, and Stats */}
            <div className="lg:col-span-6 space-y-7">
              <div className="space-y-4">
                <p className="text-sm font-medium text-[#004A6B]">
                  Sistem Aspirasi Mahasiswa · FST UIN Jakarta
                </p>
                <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-semibold text-zinc-950 tracking-[-0.025em] leading-[1.12]">
                  Suaramu{' '}
                  <span className="bg-[#004A6B] text-white px-3 py-0.5 rounded-lg inline-block">
                    Didengar
                  </span>
                </h1>
                <p className="text-base sm:text-lg text-zinc-600 leading-relaxed max-w-xl">
                  Sampaikan aspirasi, keluhan, kritik, dan saran konstruktif langsung ke pihak <strong className="font-semibold text-zinc-900">Jurusan, Fakultas, maupun Universitas</strong> secara aman, terstruktur, dan transparan.
                </p>
              </div>

              {/* Action Box: Direct Ticket Tracker & Primary CTA */}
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

                <HeroLoginGuide />
              </div>

              {/* Statistik live dari database */}
              <LiveStats />
            </div>

            {/* Right Column: Preserved Hero Isometric Wireframe & Layered Ticket Preview */}
            <div className="lg:col-span-6 relative flex items-center justify-center py-4">
              <div className="relative w-full max-w-[480px] h-[440px] sm:h-[460px] select-none overflow-hidden sm:overflow-visible">
                {/* SVG Isometric Background Line-art / Device Shell */}
                <svg
                  className="absolute inset-0 w-full h-full text-zinc-200 stroke-current"
                  viewBox="0 0 500 480"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M50 240 L250 360 L450 240 L250 120 Z" strokeWidth="1" strokeDasharray="4 4" className="stroke-[#8CB9CC]/60" />
                  <path d="M310 140 L410 200 L410 380 L310 320 Z" stroke="#8CB9CC" strokeWidth="2" fill="#FAFAFA" />
                  <path d="M310 140 L240 180 L240 360 L310 320 Z" stroke="#00638E" strokeWidth="2" fill="#FFFFFF" />
                  <line x1="240" y1="270" x2="160" y2="310" stroke="#8CB9CC" strokeWidth="1.5" />
                  <line x1="280" y1="180" x2="180" y2="120" stroke="#8CB9CC" strokeWidth="1.5" />
                </svg>

                {/* Card 1: Ticket Header Card (Top Left) */}
                <div className="absolute top-4 left-2 sm:left-8 bg-white border border-[#BFD8E3]/70 rounded-2xl p-4 shadow-card w-[245px] sm:w-[260px] -rotate-1">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs font-semibold text-[#004A6B] bg-[#F0F7FA] border border-[#BFD8E3] px-2 py-0.5 rounded-md">
                      ASP-2026-004812
                    </span>
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-300">
                      Diproses
                    </span>
                  </div>
                  <h4 className="text-xs font-semibold text-zinc-900 line-clamp-1">
                    AC Ruang Lab Komputer 3
                  </h4>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Unit: Jurusan Teknik Informatika
                  </p>
                </div>

                {/* Card 2: Official Response Chat Bubble (Right Middle) */}
                <div className="absolute top-28 right-1 sm:right-4 bg-white border border-[#BFD8E3]/70 rounded-2xl p-4 shadow-card w-[255px] sm:w-[270px] rotate-1">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 rounded-full bg-[#00638E] text-white flex items-center justify-center text-xs font-semibold">
                      H
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-zinc-900">Dr. Husni Teja Sukmana</p>
                      <p className="text-xs text-zinc-500">Kaprodi Teknik Informatika</p>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#F0F7FA] border border-[#BFD8E3]/60 text-xs text-zinc-800 leading-snug">
                    &quot;Teknisi sarana sedang memeriksa freon dan modul blower AC Lab 3.&quot;
                  </div>
                </div>

                {/* Card 3: Task Progress Sheet (Bottom Left) */}
                <div className="absolute bottom-8 left-2 sm:left-12 bg-white border border-[#BFD8E3]/70 rounded-2xl p-4 shadow-card w-[250px] sm:w-[260px] rotate-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                      <CheckCircle2 size={14} strokeWidth={1.5} className="text-[#00638E]" />
                      <span>Progres Tindak Lanjut</span>
                    </span>
                    <span className="text-xs font-mono font-semibold text-[#00638E] tabular-nums">
                      85.3%
                    </span>
                  </div>
                  <div className="w-full bg-zinc-100 h-2 rounded-full overflow-hidden mb-2">
                    <div className="bg-[#00638E] h-full rounded-full" style={{ width: '85.3%' }} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>Verifikasi</span>
                    <span>·</span>
                    <span>Perbaikan Fisik</span>
                    <span>·</span>
                    <span className="text-[#00638E] font-medium">Tuntas</span>
                  </div>
                </div>

                {/* Category Dock Pill (Bottom Right) */}
                <div className="absolute bottom-0 right-4 sm:right-12 bg-white border border-[#BFD8E3]/70 rounded-2xl px-4 py-2 shadow-sm flex items-center gap-3 text-[#00638E]">
                  <GraduationCap size={16} strokeWidth={1.5} />
                  <Users size={16} strokeWidth={1.5} />
                  <Building2 size={16} strokeWidth={1.5} />
                  <FileText size={16} strokeWidth={1.5} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Real-time Tracking Result preview (if user searched in hero) */}
      {trackError && (
        <section className="py-6 bg-red-50 border-b border-red-200">
          <div className="max-w-4xl mx-auto px-4 flex items-center gap-3 text-red-900 text-xs sm:text-sm">
            <AlertCircle size={18} strokeWidth={1.5} className="shrink-0 text-red-600" />
            <span>{trackError}</span>
          </div>
        </section>
      )}

      {trackResult && (
        <section className="py-10 bg-zinc-50 border-b border-zinc-200">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-zinc-200 shadow-sm space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-zinc-100">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-semibold text-zinc-700 bg-zinc-100 px-2.5 py-0.5 rounded-md">
                      {trackResult.ticket_code}
                    </span>
                    <span className="text-xs text-zinc-500 font-medium">
                      {TARGET_LEVEL_LABELS[trackResult.target_level as keyof typeof TARGET_LEVEL_LABELS]?.label}
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-semibold text-zinc-900 break-words [overflow-wrap:anywhere]">
                    {trackResult.title}
                  </h3>
                </div>
                <StatusBadge status={trackResult.current_status} size="md" />
              </div>

              <p className="text-xs sm:text-sm text-zinc-700 leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                {trackResult.description}
              </p>

              <div className="pt-4 border-t border-zinc-100">
                <h4 className="text-xs font-semibold text-zinc-700 mb-4">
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
          </div>
        </section>
      )}

      {/* 2. SECTION CARA KERJA */}
      <section id="cara-kerja" className="py-20 border-b border-zinc-100 scroll-mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-xl mb-12">
            <span className="text-xs font-mono font-medium text-[#004A6B]">
              Alur pengaduan
            </span>
            <h2 className="text-3xl sm:text-4xl font-semibold text-zinc-950 tracking-tight mt-2">
              Tiga langkah, tanpa berputar-putar
            </h2>
            <p className="text-zinc-600 text-sm sm:text-base mt-2">
              Proses penyampaian aspirasi dirancang terstruktur, aman, dan mudah dipantau
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((step, i) => (
              <Reveal key={step.num} delay={i * 100} className="h-full">
                <div
                  className="group h-full bg-white rounded-xl p-6 border border-zinc-200 hover:border-[#004A6B]/50 hover:shadow-card transition-[border-color,box-shadow] duration-150"
                >
                  <span className="text-2xl font-mono font-semibold text-[#004A6B] tabular-nums block mb-4">
                    {step.num}
                  </span>
                  <h3 className="text-lg font-semibold text-zinc-900 mb-2">{step.title}</h3>
                  <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">{step.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3. SECTION KATEGORI */}
      <section id="kategori" className="py-20 bg-zinc-50/70 border-b border-zinc-100 scroll-mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-xl mb-12">
            <span className="text-xs font-mono font-medium text-[#004A6B]">
              Kategori terstruktur
            </span>
            <h2 className="text-3xl sm:text-4xl font-semibold text-zinc-950 tracking-tight mt-2">
              Apa yang ingin Anda sampaikan?
            </h2>
            <p className="text-zinc-600 text-sm sm:text-base mt-2">
              Setiap kategori dikelola oleh pejabat peninjau yang berwenang
            </p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat, i) => {
              const IconComp = cat.icon;
              return (
                <Reveal key={cat.id} delay={i * 70} className="h-full">
                  <div
                    className="group h-full bg-white rounded-xl p-6 border border-zinc-200 hover:border-[#004A6B]/50 hover:shadow-card transition-[border-color,box-shadow] duration-150 flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-lg bg-[#F0F7FA] text-[#004A6B] group-hover:bg-[#004A6B] group-hover:text-white transition-colors flex items-center justify-center mb-4">
                        <IconComp size={18} strokeWidth={1.5} />
                      </div>
                      <h3 className="text-base font-semibold text-zinc-900 mb-1.5">{cat.name}</h3>
                      <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                        {cat.description}
                      </p>
                    </div>
                    <div className="mt-6 pt-4 border-t border-zinc-100 text-xs font-semibold text-[#004A6B]">
                      <Link
                        href={`/ajukan?kategori=${encodeURIComponent(cat.name)}`}
                        className="inline-flex items-center gap-1 hover:text-[#00364E] hover:underline"
                      >
                        <span>Ajukan di kategori ini</span>
                        <ChevronRight size={14} strokeWidth={1.5} />
                      </Link>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. SECTION EDUKASI PRIVASI */}
      <section className="py-20 border-b border-zinc-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-mono font-medium text-[#004A6B]">
              Keamanan & privasi
            </span>
            <h2 className="text-3xl sm:text-4xl font-semibold text-zinc-950 tracking-tight mt-2">
              Anonim bukan berarti tak tercatat
            </h2>
            <p className="text-zinc-600 text-sm sm:text-base mt-2">
              Pilih mode yang paling sesuai dengan kebutuhan penyampaian laporan Anda
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {/* Card 1: Pakai Nama Saya */}
            <Reveal className="h-full">
              <div className="bg-white h-full rounded-xl p-6 border border-zinc-200 flex flex-col justify-between hover:border-zinc-300 hover:shadow-card transition-[border-color,box-shadow] duration-150">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-zinc-100 text-[#004A6B] flex items-center justify-center mb-4">
                    <UserCheck size={18} strokeWidth={1.5} />
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-lg font-semibold text-zinc-900">Pakai Nama Saya</h3>
                    <span className="text-xs font-medium px-2 py-0.5 rounded bg-zinc-100 text-zinc-700">
                      Transparan
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 leading-relaxed mb-4">
                    Identitas resmi Anda (Nama & NIM) akan disampaikan langsung kepada pihak Jurusan, Fakultas, atau Universitas.
                  </p>

                  <ul className="space-y-2.5 text-xs text-zinc-700">
                    <li className="flex items-center gap-2">
                      <Check size={14} strokeWidth={1.5} className="text-[#004A6B] shrink-0" />
                      <span>Dosen atau staf dapat mengklarifikasi kendala langsung kepada Anda.</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check size={14} strokeWidth={1.5} className="text-[#004A6B] shrink-0" />
                      <span>Cocok untuk permohonan fasilitas, surat akademik, atau administrasi pribadi.</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check size={14} strokeWidth={1.5} className="text-[#004A6B] shrink-0" />
                      <span>Tercatat lengkap di Dasbor Mahasiswa Anda.</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-zinc-100 text-xs text-zinc-500">
                  Pilihan tepat untuk urusan administratif dan perkuliahan harian
                </div>
              </div>
            </Reveal>

            {/* Card 2: Kirim Anonim */}
            <Reveal delay={120} className="h-full">
              <div className="bg-white h-full rounded-xl p-6 border border-[#004A6B] ring-1 ring-[#004A6B]/20 flex flex-col justify-between shadow-sm hover:shadow-card transition-[border-color,box-shadow] duration-150">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#004A6B] text-white flex items-center justify-center mb-4">
                    <EyeOff size={18} strokeWidth={1.5} />
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-lg font-semibold text-zinc-900">Kirim Anonim</h3>
                    <span className="text-xs font-medium px-2 py-0.5 rounded bg-[#004A6B] text-white">
                      Privasi 100%
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 leading-relaxed mb-4">
                    Sistem ASMA secara otomatis menyensor nama, NIM, dan email Anda dari seluruh tampilan akademisi dan dosen.
                  </p>

                  <ul className="space-y-2.5 text-xs text-zinc-700">
                    <li className="flex items-center gap-2">
                      <Check size={14} strokeWidth={1.5} className="text-[#004A6B] shrink-0" />
                      <span>Peninjau hanya melihat label resmi <strong className="font-semibold">Mahasiswa (Anonim)</strong>.</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check size={14} strokeWidth={1.5} className="text-[#004A6B] shrink-0" />
                      <span>Aman dari kekhawatiran intimidasi atau subjektivitas penilaian nilai.</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check size={14} strokeWidth={1.5} className="text-[#004A6B] shrink-0" />
                      <span>Anda tetap dapat memantau tiket di Dasbor Mahasiswa pribadi Anda.</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-zinc-100 text-xs text-[#004A6B] font-medium">
                  Pilihan tepat untuk kritik pelayanan dosen, transparansi ujian, atau fasilitas darurat
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 5. PITA CTA PENUTUP */}
      <section className="relative bg-gradient-to-br from-[#000000] via-[#004A6B] to-[#00638E] text-white overflow-hidden">
        <div aria-hidden className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#8CB9CC]/15 blur-3xl" />
        <span
          aria-hidden
          className="absolute -right-8 -bottom-20 text-[10rem] sm:text-[14rem] font-semibold tracking-tight text-white/[0.04] select-none leading-none"
        >
          ASMA
        </span>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-24">
          <Reveal>
            <p className="font-mono text-xs text-[#BFD8E3] mb-4">
              ASP-2026 · Transparan · Anonim · Terlacak
            </p>
            <h2 className="text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-[-0.025em] leading-[1.12] max-w-3xl">
              Suarakan{' '}
              <span className="bg-white text-[#004A6B] px-3 py-0.5 rounded-lg inline-block">
                sekarang
              </span>
            </h2>
            <p className="text-[#BFD8E3] text-sm sm:text-base mt-5 max-w-xl leading-relaxed">
              Satu tiket resmi untuk setiap suara. Tulis hari ini, pantau penanganannya sampai tuntas.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mt-8">
              <Link
                href="/ajukan"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-white text-[#004A6B] font-semibold text-sm hover:bg-[#E0EFF5] transition-colors"
              >
                <Send size={15} strokeWidth={1.5} />
                <span>Ajukan aspirasi</span>
              </Link>
              <Link
                href="/lacak"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-white/35 text-white font-semibold text-sm hover:border-white hover:bg-white/10 transition-colors"
              >
                <Search size={15} strokeWidth={1.5} />
                <span>Lacak status tiket</span>
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 6. FOOTER */}
      <Footer />
    </div>
  );
}
