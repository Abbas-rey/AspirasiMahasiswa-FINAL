'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  EyeOff,
  UserCheck,
  FileText,
  ExternalLink,
  ShieldAlert,
  Link as LinkIcon,
  ArrowRightLeft,
  UploadCloud,
  Trash2,
  X,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { Timeline } from '@/components/Timeline';
import { TARGET_LEVEL_LABELS } from '@/lib/constants';
import { formatDateTime, formatDate } from '@/lib/utils';
import { AspirationStatus, TargetLevel } from '@prisma/client';

const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MiB = 10,485,760 bytes
const ALLOWED_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png', '.webp'];

export default function AkademisiAspirasiDetailPage() {
  const params = useParams();
  const router = useRouter();
  const ticketCode = (params?.ticketCode as string) || '';

  const [aspiration, setAspiration] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Status update + Resolution Proof state
  const [newStatus, setNewStatus] = useState<AspirationStatus>('DIPROSES');
  const [officialResponse, setOfficialResponse] = useState('');
  const [resolutionFiles, setResolutionFiles] = useState<File[]>([]);
  const [resolutionDriveLink, setResolutionDriveLink] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateSuccess, setUpdateSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Transfer / Disposition modal state
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferTo, setTransferTo] = useState<TargetLevel>('FAKULTAS');
  const [transferNote, setTransferNote] = useState('');
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);

  useEffect(() => {
    fetchDetail();
  }, [ticketCode]);

  const fetchDetail = async () => {
    setLoading(true);
    setForbidden(false);
    setError(null);
    try {
      const res = await fetch(`/api/aspirations/${ticketCode}`);
      const data = await res.json();
      if (res.status === 403) {
        setForbidden(true);
        throw new Error(data.error || 'Anda tidak memiliki kewenangan mengakses aspirasi ini.');
      }
      if (!res.ok) {
        throw new Error(data.error || 'Aspirasi tidak ditemukan');
      }
      setAspiration(data.aspiration);
      setNewStatus(data.aspiration.current_status);
      setResolutionDriveLink(data.aspiration.resolution_drive_link || '');

      // Pre-select valid transfer target excluding current target_level
      const allLevels: TargetLevel[] = ['JURUSAN', 'FAKULTAS', 'UNIVERSITAS'];
      const firstOther = allLevels.find((l) => l !== data.aspiration.target_level) || 'FAKULTAS';
      setTransferTo(firstOther);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat detail laporan.');
    } finally {
      setLoading(false);
    }
  };

  const existingResolutionAttachments =
    aspiration?.attachments?.filter((a: any) => a.kind === 'RESOLUTION') || [];
  const submissionAttachments =
    aspiration?.attachments?.filter((a: any) => a.kind !== 'RESOLUTION') || [];

  const handleResolutionFileSelect = (selectedList: FileList | null) => {
    if (!selectedList) return;
    setFileError(null);
    const incoming = Array.from(selectedList);

    const remainingSlots = MAX_FILES - existingResolutionAttachments.length - resolutionFiles.length;
    if (incoming.length > remainingSlots) {
      setFileError(
        `Maksimal ${MAX_FILES} file bukti penyelesaian (tersisa ${Math.max(0, remainingSlots)} slot lagi).`
      );
      return;
    }

    const validIncoming: File[] = [];
    for (const file of incoming) {
      const lower = file.name.toLowerCase();
      const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
      if (!hasValidExt) {
        setFileError(`Format "${file.name}" tidak diizinkan. Gunakan PDF, JPG, JPEG, PNG, atau WEBP.`);
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setFileError(`Ukuran file "${file.name}" melebihi batas maksimal 10MB (10.485.760 bytes).`);
        return;
      }
      validIncoming.push(file);
    }

    setResolutionFiles((prev) => [...prev, ...validIncoming]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFileError(null);
    setUpdateSuccess(false);

    if (newStatus === 'DITOLAK' && !officialResponse.trim()) {
      setError('Alasan penolakan wajib dituliskan pada kolom tanggapan resmi.');
      return;
    }

    if (resolutionDriveLink.trim()) {
      const candidate = /^https?:\/\//i.test(resolutionDriveLink.trim())
        ? resolutionDriveLink.trim()
        : `https://${resolutionDriveLink.trim()}`;
      try {
        const parsed = new URL(candidate);
        if (!parsed.hostname || !parsed.hostname.includes('.')) {
          throw new Error('invalid');
        }
      } catch {
        setError('Format tautan Google Drive / URL bukti penyelesaian tidak valid.');
        return;
      }
    }

    setUpdateLoading(true);
    try {
      const formData = new FormData();
      formData.append('status', newStatus);
      if (officialResponse.trim()) {
        formData.append('response_text', officialResponse.trim());
      }
      formData.append('resolution_drive_link', resolutionDriveLink.trim());
      resolutionFiles.forEach((file) => {
        formData.append('resolution_files', file);
      });

      const res = await fetch(`/api/aspirations/${ticketCode}`, {
        method: 'PATCH',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memperbarui status');
      }

      setOfficialResponse('');
      setResolutionFiles([]);
      setUpdateSuccess(true);
      await fetchDetail();
      setTimeout(() => setUpdateSuccess(false), 3500);
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setUpdateLoading(false);
    }
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTransferError(null);

    if (!transferNote.trim() || transferNote.trim().length < 3) {
      setTransferError('Catatan atau alasan pengoperan wajib diisi.');
      return;
    }

    setTransferLoading(true);
    try {
      const res = await fetch(`/api/aspirations/${ticketCode}/transfer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to_level: transferTo,
          note: transferNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengoper aspirasi.');
      }

      setShowTransferModal(false);
      setTransferNote('');
      router.push('/dashboard/akademisi');
      router.refresh();
    } catch (err: any) {
      setTransferError(err.message || 'Terjadi kesalahan saat mengoper aspirasi.');
    } finally {
      setTransferLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="w-6 h-6 border-2 border-[#004A6B] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        <p className="text-xs font-mono text-zinc-500">Memuat detail laporan</p>
      </div>
    );
  }

  if ((error || forbidden) && !aspiration) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div role="alert" className="p-6 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs mb-5 space-y-2">
          <div className="w-10 h-10 rounded-lg bg-red-100 text-red-700 flex items-center justify-center mx-auto">
            {forbidden ? <Lock size={18} strokeWidth={1.5} /> : <AlertCircle size={18} strokeWidth={1.5} />}
          </div>
          <p className="font-semibold text-sm text-red-950">
            {forbidden ? 'Akses Ditolak (403 Forbidden)' : 'Gagal Memuat Detail'}
          </p>
          <p>{error}</p>
        </div>
        <Link
          href="/dashboard/akademisi"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#004A6B] text-white text-xs font-medium hover:bg-[#00364E] transition-colors"
        >
          <ArrowLeft size={14} strokeWidth={1.5} />
          <span>Kembali ke dasbor</span>
        </Link>
      </div>
    );
  }

  const targetMeta = TARGET_LEVEL_LABELS[aspiration.target_level as TargetLevel];
  const isReadOnly = Boolean(aspiration.is_read_only_transferred);
  const canTransfer =
    !isReadOnly &&
    aspiration.current_status !== 'SELESAI' &&
    aspiration.current_status !== 'DITOLAK';
  const transferOptions: TargetLevel[] = (['JURUSAN', 'FAKULTAS', 'UNIVERSITAS'] as TargetLevel[]).filter(
    (lvl) => lvl !== aspiration.target_level
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Navigation */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/akademisi"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-600 hover:text-[#004A6B] transition-colors"
        >
          <ArrowLeft size={14} strokeWidth={1.5} />
          <span>Kembali ke daftar peninjauan</span>
        </Link>

        {canTransfer && (
          <button
            type="button"
            onClick={() => {
              setTransferError(null);
              setShowTransferModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#BFD8E3] bg-[#F0F7FA] hover:bg-[#E0EFF5] text-[#004A6B] text-xs font-semibold transition-colors cursor-pointer"
          >
            <ArrowRightLeft size={14} strokeWidth={1.5} />
            <span>Oper / Disposisi ke Ranah Lain</span>
          </button>
        )}
      </div>

      {/* Read-only notice for transferred aspirations */}
      {isReadOnly && (
        <div className="mb-6 p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-950 text-xs flex items-start gap-2.5">
          <ArrowRightLeft size={16} strokeWidth={1.5} className="shrink-0 text-sky-700 mt-0.5" />
          <div>
            <p className="font-semibold">Mode Baca-Saja (Aspirasi Telah Dialihkan)</p>
            <p className="mt-0.5 text-sky-900">
              Kepemilikan aktif aspirasi ini telah berpindah ke ranah <strong>{targetMeta?.label || aspiration.target_level}</strong>. Anda tetap dapat memantau riwayat dan bukti penyelesaiannya secara read-only.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Detail Lengkap */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-xl p-6 border border-zinc-200">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-200">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-semibold text-[#004A6B] bg-[#F0F7FA] px-2 py-0.5 rounded border border-[#BFD8E3]">
                  {aspiration.ticket_code}
                </span>
                <span className="text-xs text-zinc-600 px-2 py-0.5 rounded border border-zinc-200">
                  {targetMeta?.label || aspiration.target_level}
                </span>
                <span className="text-xs text-zinc-600 px-2 py-0.5 rounded bg-zinc-50 border border-zinc-200">
                  {aspiration.category?.category_name}
                </span>
              </div>
              <StatusBadge status={aspiration.current_status} size="md" />
            </div>

            <h1 className="text-xl font-semibold text-zinc-950 mt-4 leading-snug break-words [overflow-wrap:anywhere]">
              {aspiration.title}
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-5 p-3.5 rounded-lg bg-zinc-50 border border-zinc-200 text-xs">
              <div>
                <span className="text-zinc-500 block text-xs font-mono mb-1">Pelapor</span>
                {aspiration.is_anonymous ? (
                  <span className="inline-flex items-center gap-1 text-zinc-700 font-medium">
                    <EyeOff size={12} strokeWidth={1.5} />
                    <span>Mahasiswa (Anonim)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-zinc-900 font-medium">
                    <UserCheck size={12} strokeWidth={1.5} />
                    <span>{aspiration.user?.name}</span>
                  </span>
                )}
                {!aspiration.is_anonymous && (
                  <span className="block font-mono text-xs text-zinc-500 mt-0.5">
                    NIM: {aspiration.user?.nim_nip}
                  </span>
                )}
              </div>

              <div>
                <span className="text-zinc-500 block text-xs font-mono mb-1">Waktu kejadian</span>
                <span className="font-medium text-zinc-900">
                  {formatDate(aspiration.incident_date)}
                </span>
                <span className="block text-xs font-mono text-zinc-500 mt-0.5">
                  {aspiration.incident_time}
                </span>
              </div>

              <div>
                <span className="text-zinc-500 block text-xs font-mono mb-1">Waktu masuk sistem</span>
                <span className="font-medium text-zinc-900 font-mono tabular-nums">
                  {formatDateTime(aspiration.created_at)}
                </span>
              </div>
            </div>

            {aspiration.is_anonymous && (
              <div className="mb-5 p-3 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-700 text-xs flex items-center gap-2">
                <ShieldAlert size={15} strokeWidth={1.5} className="shrink-0 text-zinc-500" />
                <span>
                  <strong className="font-semibold">Aturan Privasi:</strong> Laporan ini dikirim dalam mode Anonim. Identitas asli mahasiswa dilindungi sistem.
                </span>
              </div>
            )}

            <div className="space-y-2">
              <span className="text-xs font-mono text-zinc-500 block">
                Uraian lengkap kejadian
              </span>
              <div className="p-4 rounded-lg bg-zinc-50 border border-zinc-200 text-xs text-zinc-800 leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                {aspiration.description}
              </div>
            </div>

            {/* Submission Attachments */}
            {submissionAttachments.length > 0 && (
              <div className="mt-5 pt-5 border-t border-zinc-200">
                <span className="text-xs font-mono text-zinc-500 block mb-2">
                  Bukti pendukung pelapor ({submissionAttachments.length} berkas)
                </span>
                <div className="space-y-2">
                  {submissionAttachments.map((att: any) => (
                    <a
                      key={att.id}
                      href={att.file_path}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={att.file_name}
                      className="p-3 rounded-lg border border-zinc-200 hover:border-[#004A6B]/50 flex items-center justify-between transition-colors group"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-md bg-zinc-100 text-zinc-600 flex items-center justify-center">
                          <FileText size={14} strokeWidth={1.5} />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-zinc-900 group-hover:text-[#004A6B]">
                            {att.file_name}
                          </p>
                          <p className="text-xs font-mono text-zinc-500 tabular-nums">
                            {(att.file_size / (1024 * 1024)).toFixed(2)} MB · {att.file_type}
                          </p>
                        </div>
                      </div>
                      <ExternalLink size={13} strokeWidth={1.5} className="text-zinc-400 group-hover:text-[#004A6B]" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Pelapor Google Drive Link */}
            {aspiration.drive_link && (
              <div className="mt-5 pt-5 border-t border-zinc-200">
                <span className="text-xs font-mono text-zinc-500 block mb-2">
                  Tautan bukti eksternal pelapor
                </span>
                <a
                  href={aspiration.drive_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 hover:border-[#004A6B]/50 flex items-center justify-between transition-colors group"
                >
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <div className="w-7 h-7 rounded-md bg-[#004A6B] text-white flex items-center justify-center shrink-0">
                      <LinkIcon size={14} strokeWidth={1.5} />
                    </div>
                    <div className="truncate">
                      <p className="text-xs font-medium text-zinc-900 group-hover:underline truncate max-w-xs sm:max-w-md">
                        {aspiration.drive_link}
                      </p>
                      <p className="text-xs font-mono text-zinc-500">
                        Buka tautan bukti di tab baru
                      </p>
                    </div>
                  </div>
                  <ExternalLink size={13} strokeWidth={1.5} className="text-zinc-400 group-hover:text-[#004A6B] shrink-0" />
                </a>
              </div>
            )}

            {/* Resolution Proof Attachments & Drive Link */}
            {(existingResolutionAttachments.length > 0 || aspiration.resolution_drive_link) && (
              <div className="mt-5 pt-5 border-t border-zinc-200 space-y-3">
                <span className="text-xs font-mono text-[#004A6B] font-semibold block">
                  Bukti penyelesaian resmi ({existingResolutionAttachments.length} berkas)
                </span>
                {existingResolutionAttachments.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {existingResolutionAttachments.map((att: any) => {
                      const isImage = att.file_type?.startsWith('image/');
                      return (
                        <a
                          key={att.id}
                          href={att.file_path}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={att.file_name}
                          className="rounded-lg border border-[#BFD8E3] bg-[#F0F7FA]/50 hover:border-[#004A6B] overflow-hidden flex flex-col transition-colors group"
                        >
                          {isImage && (
                            <div className="h-32 bg-white border-b border-[#BFD8E3] overflow-hidden flex items-center justify-center">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={att.file_path}
                                alt={att.file_name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="p-3 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 overflow-hidden">
                              <FileText size={14} strokeWidth={1.5} className="text-[#004A6B] shrink-0" />
                              <div className="overflow-hidden">
                                <p className="text-xs font-medium text-zinc-900 truncate">
                                  {att.file_name}
                                </p>
                                <p className="text-xs font-mono text-zinc-500 tabular-nums">
                                  {(att.file_size / (1024 * 1024)).toFixed(2)} MB
                                </p>
                              </div>
                            </div>
                            <ExternalLink size={13} strokeWidth={1.5} className="text-[#004A6B] shrink-0" />
                          </div>
                        </a>
                      );
                    })}
                  </div>
                )}

                {aspiration.resolution_drive_link && (
                  <a
                    href={aspiration.resolution_drive_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 rounded-lg bg-[#F0F7FA] border border-[#BFD8E3] hover:border-[#004A6B] flex items-center justify-between transition-colors group"
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <div className="w-7 h-7 rounded-md bg-[#004A6B] text-white flex items-center justify-center shrink-0">
                        <LinkIcon size={14} strokeWidth={1.5} />
                      </div>
                      <div className="truncate">
                        <p className="text-xs font-medium text-zinc-900 group-hover:underline truncate max-w-xs sm:max-w-md">
                          {aspiration.resolution_drive_link}
                        </p>
                        <p className="text-xs font-mono text-[#004A6B]">
                          Tautan bukti penyelesaian (Google Drive / Cloud)
                        </p>
                      </div>
                    </div>
                    <ExternalLink size={13} strokeWidth={1.5} className="text-[#004A6B] shrink-0" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Actions & Timeline */}
        <div className="lg:col-span-5 space-y-6">
          {!isReadOnly && (
            <div className="bg-white rounded-xl p-6 border border-zinc-200">
              <span className="text-xs font-mono text-zinc-800 font-semibold block mb-4">
                Tindak lanjut, tanggapan & bukti penyelesaian
              </span>

              {error && (
                <div role="alert" className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs flex items-center gap-2">
                  <AlertCircle size={15} strokeWidth={1.5} className="shrink-0 text-red-600" />
                  <span>{error}</span>
                </div>
              )}

              {updateSuccess && (
                <div className="mb-4 p-3 rounded-lg bg-[#F0F7FA] border border-[#BFD8E3] text-[#004A6B] text-xs flex items-center gap-2">
                  <CheckCircle2 size={15} strokeWidth={1.5} className="shrink-0 text-[#004A6B]" />
                  <span>Pembaruan status, tanggapan, dan bukti berhasil disimpan.</span>
                </div>
              )}

              <form onSubmit={handleUpdateSubmit} noValidate className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-900 mb-1.5">
                    Ubah status laporan
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as AspirationStatus)}
                    className="w-full px-3 py-2.5 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 bg-white focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 transition-colors"
                  >
                    <option value="DITERIMA">Diajukan (Verifikasi awal)</option>
                    {aspiration.current_status === 'DIALIHKAN' && (
                      <option value="DIALIHKAN">Dialihkan (Disposisi masuk — pilih status baru)</option>
                    )}
                    <option value="DIPROSES">Diproses (Sedang ditelaah/dikoordinasikan)</option>
                    <option value="DITINDAKLANJUTI">Ditindaklanjuti (Aksi di lapangan)</option>
                    <option value="SELESAI">Selesai (Tuntas dan ditutup)</option>
                    <option value="DITOLAK">Ditolak (Wajib sertakan alasan)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-900 mb-1.5">
                    {newStatus === 'DITOLAK' ? 'Alasan penolakan resmi *' : 'Ringkasan tindak lanjut / tanggapan resmi'}
                  </label>
                  <textarea
                    rows={4}
                    value={officialResponse}
                    onChange={(e) => setOfficialResponse(e.target.value)}
                    placeholder={
                      newStatus === 'DITOLAK'
                        ? 'Wajib tuliskan alasan mengapa aspirasi ini ditolak'
                        : 'Tuliskan ringkasan hasil pengerjaan, keterangan tindakan, atau jawaban untuk mahasiswa'
                    }
                    className="w-full px-3 py-2.5 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 transition-colors leading-relaxed resize-y"
                  />
                </div>

                {/* Upload Bukti Penyelesaian */}
                <div className="pt-2 border-t border-zinc-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-zinc-900">
                      Unggah bukti penyelesaian (opsional)
                    </label>
                    <span className="text-xs font-mono text-zinc-500 tabular-nums">
                      {existingResolutionAttachments.length + resolutionFiles.length}/{MAX_FILES} berkas
                    </span>
                  </div>

                  {fileError && (
                    <div role="alert" className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs flex items-center gap-2">
                      <AlertCircle size={14} strokeWidth={1.5} className="shrink-0 text-red-600" />
                      <span>{fileError}</span>
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={(e) => handleResolutionFileSelect(e.target.files)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={existingResolutionAttachments.length + resolutionFiles.length >= MAX_FILES}
                    className="w-full p-4 rounded-lg border-2 border-dashed border-zinc-300 hover:border-[#004A6B] bg-zinc-50 hover:bg-[#F0F7FA]/40 text-center transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <UploadCloud size={18} strokeWidth={1.5} className="mx-auto text-[#004A6B] mb-1" />
                    <p className="text-xs font-medium text-zinc-800">
                      Pilih file bukti penyelesaian
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      PDF, JPG, PNG, atau WEBP · Maks 5 file · Maks 10 MB per file
                    </p>
                  </button>

                  {resolutionFiles.length > 0 && (
                    <div className="space-y-1.5">
                      {resolutionFiles.map((file, idx) => (
                        <div
                          key={`${file.name}-${idx}`}
                          className="p-2.5 rounded-lg border border-zinc-200 bg-zinc-50 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="truncate">
                            <p className="font-medium text-zinc-900 truncate">{file.name}</p>
                            <p className="font-mono text-zinc-500 tabular-nums">
                              {(file.size / (1024 * 1024)).toFixed(2)} MB
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setResolutionFiles((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1 text-zinc-500 hover:text-red-600 transition-colors shrink-0"
                            title="Hapus dari antrean upload"
                          >
                            <Trash2 size={14} strokeWidth={1.5} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div>
                    <label htmlFor="res-drive-link" className="block text-xs font-semibold text-zinc-900 mb-1">
                      Tautan Google Drive bukti penyelesaian <span className="font-normal text-zinc-500">(opsional)</span>
                    </label>
                    <div className="relative">
                      <LinkIcon size={14} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                      <input
                        id="res-drive-link"
                        type="url"
                        value={resolutionDriveLink}
                        onChange={(e) => setResolutionDriveLink(e.target.value)}
                        placeholder="https://drive.google.com/drive/folders/..."
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 transition-colors"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={updateLoading}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white text-xs font-semibold transition-colors disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {updateLoading ? (
                    <span>Menyimpan</span>
                  ) : (
                    <>
                      <CheckCircle2 size={14} strokeWidth={1.5} />
                      <span>Simpan pembaruan</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* Card Perjalanan Aspirasi */}
          <div className="bg-white rounded-xl p-6 border border-zinc-200">
            <span className="text-xs font-mono text-zinc-500 block mb-5">
              Perjalanan & riwayat disposisi aspirasi
            </span>

            <Timeline
              logs={aspiration.status_logs || []}
              responses={aspiration.responses || []}
              dispositions={aspiration.dispositions || []}
              currentStatus={aspiration.current_status}
            />
          </div>
        </div>
      </div>

      {/* Modal Oper / Disposisi Lintas Ranah */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/45">
          <div className="bg-white rounded-xl max-w-md w-full p-6 border border-zinc-200 shadow-card-hover">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 mb-4">
              <div className="flex items-center gap-2">
                <ArrowRightLeft size={16} strokeWidth={1.5} className="text-[#004A6B]" />
                <h3 className="text-sm font-semibold text-zinc-950">Oper / Disposisi Aspirasi</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTransferModal(false)}
                className="w-7 h-7 rounded-lg border border-zinc-200 hover:bg-zinc-100 text-zinc-600 flex items-center justify-center transition-colors"
              >
                <X size={14} strokeWidth={1.5} />
              </button>
            </div>

            <p className="text-xs text-zinc-600 leading-relaxed mb-4">
              Aspirasi <span className="font-mono font-semibold text-zinc-900">{aspiration.ticket_code}</span> saat ini berada di ranah <strong>{targetMeta?.label}</strong>. Setelah dioper, kepemilikan aktif berpindah ke ranah tujuan dengan status <strong>Dialihkan</strong>.
            </p>

            {transferError && (
              <div role="alert" className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs flex items-center gap-2">
                <AlertCircle size={14} strokeWidth={1.5} className="shrink-0 text-red-600" />
                <span>{transferError}</span>
              </div>
            )}

            <form onSubmit={handleTransferSubmit} className="space-y-4 text-xs">
              <div>
                <label htmlFor="transfer-to-level" className="block font-semibold text-zinc-900 mb-1.5">
                  Unit / ranah tujuan *
                </label>
                <select
                  id="transfer-to-level"
                  value={transferTo}
                  onChange={(e) => setTransferTo(e.target.value as TargetLevel)}
                  className="w-full px-3 py-2.5 rounded-lg border border-zinc-300 font-medium text-zinc-900 bg-white focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30"
                >
                  {transferOptions.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {TARGET_LEVEL_LABELS[lvl].full}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="transfer-note" className="block font-semibold text-zinc-900 mb-1.5">
                  Alasan / catatan pengoperan *
                </label>
                <textarea
                  id="transfer-note"
                  rows={4}
                  required
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  placeholder="Jelaskan alasan pengalihan ranah agar unit tujuan dan pelapor memahami konteksnya"
                  className="w-full px-3 py-2.5 rounded-lg border border-zinc-300 font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 resize-y"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  disabled={transferLoading}
                  className="px-4 py-2 rounded-lg border border-zinc-200 text-zinc-700 font-medium hover:bg-zinc-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={transferLoading || !transferNote.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white font-semibold transition-colors disabled:opacity-50"
                >
                  <ArrowRightLeft size={13} strokeWidth={1.5} />
                  <span>{transferLoading ? 'Mengalihkan' : 'Konfirmasi Oper'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
