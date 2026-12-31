'use client';

import React, { useState, useEffect, useDeferredValue, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  Send,
  Search,
  Filter,
  EyeOff,
  UserCheck,
  FileText,
  Calendar,
  ChevronRight,
  X,
  ExternalLink,
  KeyRound,
  Link as LinkIcon,
  Trash2,
  Lock,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { Timeline } from '@/components/Timeline';
import { FirstLoginPasswordModal } from '@/components/FirstLoginPasswordModal';
import { TARGET_LEVEL_LABELS } from '@/lib/constants';
import { formatDate, canMahasiswaDeleteAspiration } from '@/lib/utils';
import { fetchAuthMe } from '@/lib/client-auth';

export default function MahasiswaDashboard() {
  const [user, setUser] = useState<any | null>(null);
  const [aspirations, setAspirations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedAspiration, setSelectedAspiration] = useState<any | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const detailCacheRef = useRef<Map<string, any>>(new Map());
  const detailAbortRef = useRef<AbortController | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [aspirationToDelete, setAspirationToDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
    return () => {
      detailAbortRef.current?.abort();
    };
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setFetchError(null);
    detailCacheRef.current.clear();
    try {
      const [authResult, aspRes] = await Promise.all([
        fetchAuthMe(),
        fetch('/api/aspirations?summary=1'),
      ]);

      if (authResult.ok && authResult.user) {
        setUser(authResult.user);
      }
      if (aspRes.ok) {
        const aData = await aspRes.json();
        const nextList = aData.aspirations || [];
        setAspirations(nextList);
        setSelectedAspiration((prev: any | null) =>
          prev ? nextList.find((a: any) => a.ticket_code === prev.ticket_code) || null : null
        );
      } else {
        const eData = await aspRes.json().catch(() => null);
        setFetchError(eData?.error || 'Gagal memuat daftar aspirasi dari server.');
      }
    } catch (err) {
      console.error('Fetch student dashboard error:', err);
      setFetchError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
    } finally {
      setLoading(false);
    }
  };

  const openAspirationDetail = async (asp: any) => {
    const cached = detailCacheRef.current.get(asp.ticket_code);
    if (cached) {
      setSelectedAspiration(cached);
      setDetailLoading(false);
      return;
    }

    detailAbortRef.current?.abort();
    const controller = new AbortController();
    detailAbortRef.current = controller;

    // Show modal immediately with summary data
    setSelectedAspiration(asp);
    setDetailLoading(true);

    try {
      const res = await fetch(`/api/aspirations/${encodeURIComponent(asp.ticket_code)}`, {
        signal: controller.signal,
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.aspiration) {
          detailCacheRef.current.set(asp.ticket_code, data.aspiration);
          setSelectedAspiration((prev: any | null) =>
            prev?.ticket_code === asp.ticket_code ? data.aspiration : prev
          );
        }
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        console.error('Fetch aspiration detail error:', err);
      }
    } finally {
      if (detailAbortRef.current === controller) {
        setDetailLoading(false);
      }
    }
  };

  const handleDeleteAspiration = async (ticketCode: string) => {
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/aspirations/${ticketCode}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          fetchData();
        }
        throw new Error(data.error || 'Gagal menghapus aspirasi.');
      }

      detailCacheRef.current.delete(ticketCode);
      setAspirations((prev) => prev.filter((a) => a.ticket_code !== ticketCode));
      if (selectedAspiration?.ticket_code === ticketCode) {
        setSelectedAspiration(null);
      }
      setAspirationToDelete(null);
      setToastMessage(`Aspirasi ${ticketCode} berhasil dihapus.`);
      setTimeout(() => setToastMessage(null), 4000);
    } catch (err: any) {
      setDeleteError(err.message || 'Terjadi kesalahan sistem saat menghapus.');
    } finally {
      setDeleting(false);
    }
  };

  const filteredAspirations = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return aspirations.filter((asp) => {
      const matchStatus = selectedStatus === 'ALL' || asp.current_status === selectedStatus;
      if (!matchStatus) return false;
      if (!q) return true;
      return (
        (asp.title || '').toLowerCase().includes(q) ||
        (asp.ticket_code || '').toLowerCase().includes(q)
      );
    });
  }, [aspirations, deferredSearch, selectedStatus]);

  const inProgressCount = useMemo(
    () =>
      aspirations.filter((a) =>
        ['DIALIHKAN', 'DIPROSES', 'DITINDAKLANJUTI'].includes(a.current_status)
      ).length,
    [aspirations]
  );

  const completedCount = useMemo(
    () => aspirations.filter((a) => a.current_status === 'SELESAI').length,
    [aspirations]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Header */}
      <div className="border border-zinc-200 bg-white rounded-xl p-6 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-xs font-mono text-[#004A6B] block mb-1 font-medium">
            Dasbor mahasiswa
          </span>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
            Aspirasi & Laporan Saya
          </h1>
          <p className="text-sm text-zinc-600 mt-1 max-w-xl">
            Pantau status penanganan aspirasi, kritik, dan masukan yang telah Anda sampaikan secara transparan.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/ajukan"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#004A6B] text-white font-semibold text-xs hover:bg-[#00364E] transition-colors"
          >
            <Send size={14} strokeWidth={1.5} />
            <span>Ajukan aspirasi</span>
          </Link>
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div role="status" aria-live="polite" className="mb-6 p-3.5 rounded-xl bg-[#F0F7FA] border border-[#BFD8E3] text-[#004A6B] text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={15} strokeWidth={1.5} className="text-[#004A6B] shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-[#004A6B] hover:text-[#00364E] p-1"
          >
            <X size={14} strokeWidth={1.5} />
          </button>
        </div>
      )}

      {/* Password Change Reminder Banner if user still uses default password */}
      {user?.must_change_pwd && (
        <div className="mb-6 p-4 rounded-xl border border-zinc-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#F0F7FA] text-[#004A6B] border border-[#BFD8E3] flex items-center justify-center shrink-0">
              <KeyRound size={16} strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-xs font-semibold text-zinc-950">Akun Anda masih menggunakan password bawaan</p>
              <p className="text-xs text-zinc-600">Tingkatkan keamanan akun dengan memperbarui password Anda sekarang.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswordModal(true)}
            className="px-3.5 py-2 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white text-xs font-semibold shrink-0 transition-colors"
          >
            Ganti Password
          </button>
        </div>
      )}

      {/* Password Modal */}
      {showPasswordModal && user && (
        <FirstLoginPasswordModal
          isOpen={showPasswordModal}
          userName={user.name}
          onSuccess={() => {
            setShowPasswordModal(false);
            setUser((prev: any) => ({ ...prev, must_change_pwd: false }));
          }}
          onSkip={() => setShowPasswordModal(false)}
        />
      )}

      {/* Main Grid: Left List (8 cols), Right Info Card (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Riwayat Aspirasi */}
        <div className="lg:col-span-8 space-y-4">
          {/* Filter Bar */}
          <div className="bg-white rounded-xl p-3 border border-zinc-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 w-full">
              <Search size={15} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari judul atau kode tiket"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 transition-colors"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter size={14} strokeWidth={1.5} className="text-zinc-500 shrink-0" />
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-3 py-2 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 bg-white focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 w-full sm:w-auto"
              >
                <option value="ALL">Semua status</option>
                <option value="DITERIMA">Diajukan</option>
                <option value="DIALIHKAN">Dialihkan</option>
                <option value="DIPROSES">Diproses</option>
                <option value="DITINDAKLANJUTI">Ditindaklanjuti</option>
                <option value="SELESAI">Selesai</option>
                <option value="DITOLAK">Ditolak</option>
              </select>
            </div>
          </div>

          {/* List of Aspirations */}
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-28 bg-white rounded-xl border border-zinc-200 p-5" />
              ))}
            </div>
          ) : fetchError ? (
            <div role="alert" className="bg-white rounded-xl p-12 text-center border border-red-200">
              <div className="w-12 h-12 rounded-lg bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-3">
                <AlertCircle size={22} strokeWidth={1.5} />
              </div>
              <h3 className="text-sm font-semibold text-zinc-900">Gagal memuat aspirasi</h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">{fetchError}</p>
              <button
                type="button"
                onClick={fetchData}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#004A6B] text-white text-xs font-medium hover:bg-[#00364E] transition-colors"
              >
                <RefreshCw size={13} strokeWidth={1.5} />
                <span>Coba lagi</span>
              </button>
            </div>
          ) : filteredAspirations.length === 0 ? (
            <div className="bg-white rounded-xl p-12 text-center border border-zinc-200">
              <div className="w-12 h-12 rounded-lg bg-zinc-100 text-zinc-500 flex items-center justify-center mx-auto mb-3">
                <FileText size={22} strokeWidth={1.5} />
              </div>
              <h3 className="text-sm font-semibold text-zinc-900">Belum ada aspirasi</h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                {search || selectedStatus !== 'ALL'
                  ? 'Tidak ada laporan yang sesuai dengan filter pencarian.'
                  : 'Anda belum mengajukan aspirasi apa pun. Klik tombol di bawah untuk membuat laporan pertama.'}
              </p>
              {!search && selectedStatus === 'ALL' && (
                <div className="mt-4">
                  <Link
                    href="/ajukan"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#004A6B] text-white text-xs font-medium hover:bg-[#00364E] transition-colors"
                  >
                    <Send size={13} strokeWidth={1.5} />
                    <span>Mulai ajukan sekarang</span>
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAspirations.map((asp) => {
                const targetMeta = TARGET_LEVEL_LABELS[asp.target_level as keyof typeof TARGET_LEVEL_LABELS];
                const canDelete = canMahasiswaDeleteAspiration(asp);

                return (
                  <div
                    key={asp.id}
                    onClick={() => openAspirationDetail(asp)}
                    className="cv-list-item bg-white rounded-xl p-5 border border-zinc-200 hover:border-[#004A6B]/60 hover:shadow-card transition-[border-color,box-shadow] cursor-pointer group"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-2 flex-wrap text-xs text-zinc-600">
                        <span className="font-mono font-semibold text-[#004A6B] bg-[#F0F7FA] border border-[#BFD8E3] px-2 py-0.5 rounded">
                          {asp.ticket_code}
                        </span>
                        <span className="font-medium text-zinc-700">
                          {targetMeta?.label || asp.target_level}
                        </span>
                        <span aria-hidden className="text-zinc-300">·</span>
                        <span>
                          {asp.category?.category_name}
                        </span>
                        {asp.is_anonymous ? (
                          <span className="inline-flex items-center gap-1 text-xs text-[#004A6B] px-2 py-0.5 rounded border border-[#BFD8E3] bg-[#F0F7FA] font-mono">
                            <EyeOff size={12} strokeWidth={1.5} />
                            <span>Anonim</span>
                          </span>
                        ) : (
                          <>
                            <span aria-hidden className="text-zinc-300">·</span>
                            <span className="inline-flex items-center gap-1 text-zinc-500">
                              <UserCheck size={12} strokeWidth={1.5} />
                              <span>Identitas asli</span>
                            </span>
                          </>
                        )}
                      </div>
                      <StatusBadge status={asp.current_status} size="sm" />
                    </div>

                    <h3 className="text-sm font-semibold text-zinc-950 group-hover:text-[#004A6B] transition-colors line-clamp-1 break-words [overflow-wrap:anywhere] mb-1">
                      {asp.title}
                    </h3>
                    <p className="text-xs text-zinc-600 line-clamp-2 leading-relaxed break-words [overflow-wrap:anywhere] mb-3">
                      {asp.description}
                    </p>

                    <div className="pt-3 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-500">
                      <div className="flex items-center gap-1.5 font-mono">
                        <Calendar size={13} strokeWidth={1.5} className="text-zinc-400" />
                        <span>{formatDate(asp.created_at)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {canDelete && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteError(null);
                              setAspirationToDelete(asp);
                            }}
                            title="Hapus aspirasi ini"
                            aria-label={`Hapus aspirasi ${asp.ticket_code}`}
                            className="p-1.5 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 size={13} strokeWidth={1.5} />
                          </button>
                        )}
                        <span className="text-[#004A6B] font-medium inline-flex items-center gap-1">
                          <span>Detail</span>
                          <ChevronRight size={13} strokeWidth={1.5} />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Identity & Info Card */}
        <div className="lg:col-span-4 space-y-4">
          {/* Active Session Card */}
          <div className="bg-white rounded-xl p-5 border border-zinc-200">
            <span className="text-xs font-mono text-zinc-500 block mb-3 font-medium">
              Sesi akun aktif
            </span>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-[#004A6B] text-white flex items-center justify-center font-mono font-medium text-sm">
                {user?.name?.charAt(0) || 'M'}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-medium text-zinc-950 truncate">{user?.name || '-'}</p>
                <p className="text-xs font-mono text-zinc-500">{user?.nim_nip || '-'}</p>
                <span className="inline-block mt-0.5 text-xs font-mono text-zinc-600 px-1.5 py-0.5 rounded bg-zinc-100 border border-zinc-200">
                  Mahasiswa
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-100 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">Total laporan</span>
                <span className="font-mono font-medium text-zinc-950 tabular-nums">{aspirations.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">Sedang diproses</span>
                <span className="font-mono font-medium text-zinc-800 tabular-nums">
                  {inProgressCount}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">Selesai</span>
                <span className="font-mono font-medium text-zinc-950 tabular-nums">
                  {completedCount}
                </span>
              </div>
            </div>
          </div>

          {/* Privacy Reassurance Card */}
          <div className="rounded-xl p-5 bg-[#004A6B] text-white border border-[#00364E]">
            <h4 className="text-xs font-semibold text-white mb-1.5">
              Bisa anonim, tetap terlacak oleh Anda
            </h4>
            <p className="text-xs text-[#BFD8E3] leading-relaxed mb-3">
              Laporan berstatus anonim hanya menyamarkan nama Anda dari hadapan dosen dan pimpinan kampus. Di dasbor pribadi, laporan tetap tampil lengkap.
            </p>
            <Link
              href="/ajukan"
              className="inline-flex items-center gap-1.5 text-xs text-white font-medium hover:underline"
            >
              <span>Ajukan laporan baru &rarr;</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Modal Detail Aspirasi */}
      {selectedAspiration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/45">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 border border-zinc-200 shadow-card-hover max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 mb-5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-zinc-700 bg-zinc-100 px-2 py-0.5 rounded border border-zinc-200">
                  {selectedAspiration.ticket_code}
                </span>
                <span className="text-xs text-zinc-500">
                  {selectedAspiration.category?.category_name}
                </span>
              </div>
              <button
                onClick={() => setSelectedAspiration(null)}
                className="w-7 h-7 rounded-lg border border-zinc-200 hover:bg-zinc-100 text-zinc-600 flex items-center justify-center text-xs transition-colors"
              >
                <X size={14} strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-lg font-semibold text-zinc-950 break-words [overflow-wrap:anywhere] min-w-0">
                {selectedAspiration.title}
              </h2>
              <StatusBadge status={selectedAspiration.current_status} size="md" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs mb-5">
              <div>
                <span className="text-zinc-500 block text-xs font-mono">Tujuan</span>
                <span className="font-medium text-zinc-800">
                  {TARGET_LEVEL_LABELS[selectedAspiration.target_level as keyof typeof TARGET_LEVEL_LABELS]?.label}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block text-xs font-mono">Mode identitas</span>
                <span className="font-medium text-zinc-800">
                  {selectedAspiration.is_anonymous ? 'Anonim' : 'Nama saya'}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block text-xs font-mono">Waktu kejadian</span>
                <span className="font-medium text-zinc-800">
                  {selectedAspiration.incident_time}
                </span>
              </div>
            </div>

            <div className="space-y-2 mb-5">
              <span className="text-xs font-mono text-zinc-500 block">
                Deskripsi kejadian
              </span>
              <p className="text-xs text-zinc-800 leading-relaxed bg-zinc-50 p-4 rounded-lg border border-zinc-200 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                {selectedAspiration.description}
              </p>
            </div>

            {selectedAspiration.attachments && selectedAspiration.attachments.filter((a: any) => a.kind !== 'RESOLUTION' && a.file_path).length > 0 && (
              <div className="mb-5">
                <span className="text-xs font-mono text-zinc-500 block mb-2">
                  Lampiran bukti Anda ({selectedAspiration.attachments.filter((a: any) => a.kind !== 'RESOLUTION' && a.file_path).length} berkas)
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedAspiration.attachments
                    .filter((a: any) => a.kind !== 'RESOLUTION' && a.file_path)
                    .map((att: any) => (
                      <a
                        key={att.id}
                        href={att.file_path}
                        target="_blank"
                        rel="noopener noreferrer"
                        download={att.file_name}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-medium border border-zinc-200 transition-colors"
                      >
                        <FileText size={13} strokeWidth={1.5} />
                        <span className="max-w-[200px] truncate">{att.file_name}</span>
                        <ExternalLink size={11} strokeWidth={1.5} className="text-zinc-400" />
                      </a>
                    ))}
                </div>
              </div>
            )}

            {/* Google Drive Link if present */}
            {selectedAspiration.drive_link && (
              <div className="mb-5">
                <span className="text-xs font-mono text-zinc-500 block mb-2">
                  Tautan bukti Google Drive / Cloud Anda
                </span>
                <a
                  href={selectedAspiration.drive_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-50 hover:bg-zinc-100 text-zinc-900 text-xs font-medium border border-zinc-200 transition-colors group"
                >
                  <LinkIcon size={13} strokeWidth={1.5} className="text-zinc-500 group-hover:text-zinc-950" />
                  <span className="max-w-[260px] sm:max-w-md truncate">{selectedAspiration.drive_link}</span>
                  <ExternalLink size={11} strokeWidth={1.5} className="text-zinc-400" />
                </a>
              </div>
            )}

            {/* Bukti Penyelesaian Resmi dari Akademisi */}
            {((selectedAspiration.attachments && selectedAspiration.attachments.some((a: any) => a.kind === 'RESOLUTION')) ||
              selectedAspiration.resolution_drive_link) && (
              <div className="mb-5 p-4 rounded-lg bg-[#F0F7FA]/60 border border-[#BFD8E3] space-y-3">
                <span className="text-xs font-mono font-semibold text-[#004A6B] block">
                  Bukti penyelesaian resmi
                </span>
                {selectedAspiration.attachments &&
                  selectedAspiration.attachments.filter((a: any) => a.kind === 'RESOLUTION' && a.file_path).length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {selectedAspiration.attachments
                        .filter((a: any) => a.kind === 'RESOLUTION' && a.file_path)
                        .map((att: any) => {
                          const isImage = att.file_type?.startsWith('image/');
                          return (
                            <a
                              key={att.id}
                              href={att.file_path}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={att.file_name}
                              className="rounded-lg bg-white border border-[#BFD8E3] hover:border-[#004A6B] overflow-hidden flex flex-col transition-colors"
                            >
                              {isImage && (
                                <div className="h-28 bg-zinc-50 border-b border-zinc-100 overflow-hidden">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={att.file_path}
                                    alt={att.file_name}
                                    loading="lazy"
                                    decoding="async"
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              )}
                              <div className="p-2.5 flex items-center justify-between gap-2 text-xs">
                                <span className="font-medium text-zinc-900 truncate">{att.file_name}</span>
                                <ExternalLink size={12} strokeWidth={1.5} className="text-[#004A6B] shrink-0" />
                              </div>
                            </a>
                          );
                        })}
                    </div>
                  )}

                {selectedAspiration.resolution_drive_link && (
                  <a
                    href={selectedAspiration.resolution_drive_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white hover:bg-zinc-50 text-[#004A6B] text-xs font-medium border border-[#BFD8E3] transition-colors"
                  >
                    <LinkIcon size={13} strokeWidth={1.5} />
                    <span className="max-w-[260px] sm:max-w-md truncate">{selectedAspiration.resolution_drive_link}</span>
                    <ExternalLink size={11} strokeWidth={1.5} />
                  </a>
                )}
              </div>
            )}

            {/* Perjalanan Status */}
            <div className="pt-4 border-t border-zinc-200">
              <span className="text-xs font-mono text-zinc-500 block mb-3">
                Riwayat dan tanggapan resmi
              </span>
              {detailLoading ? (
                <div className="space-y-3 py-2" aria-label="Memuat detail riwayat">
                  <div className="h-14 bg-zinc-100 rounded-lg animate-pulse" />
                  <div className="h-14 bg-zinc-100 rounded-lg animate-pulse" />
                </div>
              ) : (
                <Timeline
                  logs={selectedAspiration.status_logs || []}
                  responses={selectedAspiration.responses || []}
                  dispositions={selectedAspiration.dispositions || []}
                  currentStatus={selectedAspiration.current_status}
                />
              )}
            </div>

            {/* Modal Actions: Hapus & Tutup */}
            <div className="pt-4 mt-6 border-t border-zinc-200 flex items-center justify-between gap-3">
              {canMahasiswaDeleteAspiration(selectedAspiration) ? (
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setAspirationToDelete(selectedAspiration);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-red-700 hover:bg-red-50 border border-red-200 text-xs font-medium transition-colors cursor-pointer"
                >
                  <Trash2 size={13} strokeWidth={1.5} />
                  <span>Hapus aspirasi ini</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
                  <Lock size={13} strokeWidth={1.5} className="shrink-0 text-zinc-400" />
                  <span>Tidak dapat dihapus karena sedang atau sudah diproses akademisi</span>
                </span>
              )}
              <button
                type="button"
                onClick={() => setSelectedAspiration(null)}
                className="px-4 py-2 rounded-lg border border-zinc-200 hover:bg-zinc-100 text-zinc-700 text-xs font-medium transition-colors cursor-pointer shrink-0"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Aspirasi */}
      {aspirationToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/45">
          <div className="bg-white rounded-xl max-w-md w-full p-6 border border-zinc-200 shadow-card-hover">
            <div className="w-10 h-10 rounded-lg bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 size={18} strokeWidth={1.5} />
            </div>

            <div className="text-center mb-4">
              <h3 className="text-base font-semibold text-zinc-950">
                Hapus Aspirasi Ini?
              </h3>
              <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                Aspirasi dengan kode <span className="font-mono font-medium text-zinc-900">{aspirationToDelete.ticket_code}</span> (&quot;{aspirationToDelete.title}&quot;) beserta seluruh file bukti lampiran akan dihapus secara permanen dari sistem.
              </p>
            </div>

            {deleteError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs flex items-center gap-2">
                <AlertCircle size={14} strokeWidth={1.5} className="shrink-0 text-red-600" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setAspirationToDelete(null);
                  setDeleteError(null);
                }}
                disabled={deleting}
                className="flex-1 py-2.5 px-3 rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 text-xs font-medium transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleDeleteAspiration(aspirationToDelete.ticket_code)}
                disabled={deleting}
                className="flex-1 py-2.5 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {deleting ? (
                  <span>Menghapus</span>
                ) : (
                  <>
                    <Trash2 size={13} strokeWidth={1.5} />
                    <span>Ya, Hapus</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
