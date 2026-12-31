'use client';

import React, { useState, useEffect, useCallback, useDeferredValue, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  Search,
  EyeOff,
  UserCheck,
  ChevronRight,
  FileText,
  KeyRound,
  AlertCircle,
  RefreshCw,
  ArrowRightLeft,
} from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { TARGET_LEVEL_LABELS } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import { FirstLoginPasswordModal } from '@/components/FirstLoginPasswordModal';
import { fetchAuthMe, fetchCategoriesCached } from '@/lib/client-auth';
import { TargetLevel } from '@prisma/client';

export default function AkademisiDashboard() {
  const [user, setUser] = useState<any | null>(null);
  const [aspirations, setAspirations] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Scoping view tab: 'active' (default) vs 'transferred' (read-only history)
  const [activeView, setActiveView] = useState<'active' | 'transferred'>('active');
  const viewCacheRef = useRef<{ active?: any[]; transferred?: any[] }>({});
  const abortRef = useRef<AbortController | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Filters (instant client-side filtering)
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchViewAspirations = useCallback(async (view: 'active' | 'transferred', force = false) => {
    if (!force && viewCacheRef.current[view]) {
      setAspirations(viewCacheRef.current[view] || []);
      setFetchError(null);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (force) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await fetch(`/api/aspirations?view=${view}&summary=1`, {
        signal: controller.signal,
      });
      if (res.ok) {
        const data = await res.json();
        const list = data.aspirations || [];
        viewCacheRef.current = { ...viewCacheRef.current, [view]: list };
        setAspirations(list);
        setFetchError(null);
      } else {
        const eData = await res.json().catch(() => null);
        setFetchError(eData?.error || 'Gagal memuat daftar aspirasi dari server.');
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      console.error('Error fetching aspirations:', err);
      setFetchError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    const fetchInitialData = async () => {
      setLoading(true);
      try {
        const [authResult, cats, aspRes] = await Promise.all([
          fetchAuthMe(),
          fetchCategoriesCached(),
          fetch('/api/aspirations?view=active&summary=1'),
        ]);
        if (!active) return;
        if (authResult.ok && authResult.user) {
          setUser(authResult.user);
        }
        setCategories(cats);
        if (aspRes.ok) {
          const aData = await aspRes.json();
          const list = aData.aspirations || [];
          viewCacheRef.current = { ...viewCacheRef.current, active: list };
          setAspirations(list);
          setFetchError(null);
        } else {
          const eData = await aspRes.json().catch(() => null);
          setFetchError(eData?.error || 'Gagal memuat daftar aspirasi dari server.');
        }
      } catch (err) {
        if (!active) return;
        console.error('Error loading reviewer dashboard:', err);
        setFetchError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchInitialData();
    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, []);

  const handleViewChange = (nextView: 'active' | 'transferred') => {
    setActiveView(nextView);
    if (viewCacheRef.current[nextView]) {
      setAspirations(viewCacheRef.current[nextView] || []);
      setFetchError(null);
    } else {
      fetchViewAspirations(nextView, false);
    }
  };

  const filteredAspirations = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return aspirations.filter((asp) => {
      if (selectedStatus !== 'ALL' && asp.current_status !== selectedStatus) {
        return false;
      }
      if (selectedCategory !== 'ALL' && String(asp.category_id) !== String(selectedCategory)) {
        return false;
      }
      if (!q) return true;
      const inTitle = (asp.title || '').toLowerCase().includes(q);
      const inCode = (asp.ticket_code || '').toLowerCase().includes(q);
      const inDesc = (asp.description || '').toLowerCase().includes(q);
      const inUser =
        !asp.is_anonymous &&
        (((asp.user?.name || '').toLowerCase().includes(q)) ||
          ((asp.user?.nim_nip || '').toLowerCase().includes(q)));
      return inTitle || inCode || inDesc || inUser;
    });
  }, [aspirations, deferredSearch, selectedStatus, selectedCategory]);

  const scopeLabel = user?.scope_level
    ? TARGET_LEVEL_LABELS[user.scope_level as keyof typeof TARGET_LEVEL_LABELS]?.label
    : loading
    ? 'Memuat ranah...'
    : 'Belum Ditentukan';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Header */}
      <div className="border border-zinc-200 bg-white rounded-xl p-6 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-xs font-mono text-[#004A6B] block mb-1 font-medium">
            Dasbor peninjau · {scopeLabel}
          </span>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
            Peninjauan Aspirasi Mahasiswa
          </h1>
          <p className="text-sm text-zinc-600 mt-1 max-w-2xl">
            Kelola aspirasi khusus ranah <strong className="font-semibold text-zinc-900">{scopeLabel}</strong>, oper ke ranah lain bila diperlukan, dan unggah bukti penyelesaian resmi.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-lg bg-[#F0F7FA] border border-[#BFD8E3] text-xs">
            <span className="text-[#004A6B] block text-xs font-mono font-medium">Ranah aktif</span>
            <span className="font-semibold text-[#00364E]">{scopeLabel}</span>
          </div>
        </div>
      </div>

      {/* Password Change Reminder Banner */}
      {user?.must_change_pwd && (
        <div className="mb-6 p-4 rounded-xl border border-zinc-300 bg-zinc-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#F0F7FA] text-[#004A6B] border border-[#BFD8E3] flex items-center justify-center shrink-0">
              <KeyRound size={16} strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-xs font-semibold text-zinc-950">Akun Anda masih menggunakan password bawaan</p>
              <p className="text-xs text-zinc-600">Tingkatkan keamanan akun peninjau dengan memperbarui password Anda sekarang.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswordModal(true)}
            className="px-3.5 py-1.5 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white text-xs font-semibold shrink-0 transition-colors"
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

      {/* View Tabs (Active Scope vs Transferred Out Read-Only) */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="inline-flex items-center gap-1.5 bg-zinc-100 p-1 rounded-lg border border-zinc-200">
          <button
            type="button"
            onClick={() => handleViewChange('active')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              activeView === 'active'
                ? 'bg-[#004A6B] text-white'
                : 'text-zinc-600 hover:text-[#004A6B]'
            }`}
          >
            Antrean aktif ({scopeLabel})
          </button>
          <button
            type="button"
            onClick={() => handleViewChange('transferred')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              activeView === 'transferred'
                ? 'bg-[#004A6B] text-white'
                : 'text-zinc-600 hover:text-[#004A6B]'
            }`}
          >
            <ArrowRightLeft size={13} strokeWidth={1.5} />
            <span>Riwayat dioper</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          {activeView === 'transferred' && (
            <span className="text-xs font-mono text-zinc-500">
              Mode baca-saja untuk aspirasi yang telah dialihkan ke ranah lain
            </span>
          )}
          <button
            type="button"
            onClick={() => fetchViewAspirations(activeView, true)}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={13} strokeWidth={1.5} className={refreshing ? 'animate-spin' : ''} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* Filter Row */}
      <div className="bg-white rounded-xl p-4 border border-zinc-200 mb-6 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Search Box */}
          <div className="relative">
            <Search size={15} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau kode tiket"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 transition-colors"
            />
          </div>

          {/* Filter Status */}
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 bg-white focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 transition-colors"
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

          {/* Filter Kategori */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 bg-white focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 transition-colors"
            >
              <option value="ALL">Semua kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.category_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active Filters count summary */}
        <div className="flex items-center justify-between text-xs text-zinc-500 pt-2 border-t border-zinc-100">
          <span>
            Menampilkan <strong className="font-mono text-zinc-900 tabular-nums">{filteredAspirations.length}</strong>
            {filteredAspirations.length !== aspirations.length ? (
              <> dari <span className="font-mono tabular-nums">{aspirations.length}</span></>
            ) : null}{' '}
            aspirasi
          </span>
          {(search || selectedStatus !== 'ALL' || selectedCategory !== 'ALL') && (
            <button
              onClick={() => {
                setSearch('');
                setSelectedStatus('ALL');
                setSelectedCategory('ALL');
              }}
              className="text-zinc-600 hover:text-zinc-950 underline font-medium text-xs"
            >
              Reset semua filter
            </button>
          )}
        </div>
      </div>

      {/* Aspirations List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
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
            onClick={() => fetchViewAspirations(activeView, true)}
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
          <h3 className="text-sm font-semibold text-zinc-900">
            {activeView === 'transferred' ? 'Belum ada aspirasi yang dioper' : 'Tidak ada aspirasi di ranah ini'}
          </h3>
          <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
            {activeView === 'transferred'
              ? 'Aspirasi yang Anda oper ke unit lain akan tercatat di sini secara read-only.'
              : 'Tidak ada laporan aspirasi untuk ranah Anda yang cocok dengan filter saat ini.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAspirations.map((asp) => {
            const targetMeta = TARGET_LEVEL_LABELS[asp.target_level as TargetLevel];
            const isAnon = asp.is_anonymous;
            const latestDisp =
              asp.dispositions && asp.dispositions.length > 0
                ? asp.dispositions[asp.dispositions.length - 1]
                : null;
            const fromMeta = latestDisp
              ? TARGET_LEVEL_LABELS[latestDisp.from_level as TargetLevel]
              : null;

            return (
              <Link
                key={asp.id}
                href={`/dashboard/akademisi/aspirasi/${asp.ticket_code}`}
                className="cv-list-item block bg-white rounded-xl p-5 border border-zinc-200 hover:border-[#004A6B]/60 hover:shadow-card transition-[border-color,box-shadow] group"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left Info */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#004A6B] bg-[#F0F7FA] border border-[#BFD8E3] px-2 py-0.5 rounded">
                        {asp.ticket_code}
                      </span>
                      <span className="text-xs text-zinc-600 px-2 py-0.5 rounded border border-zinc-200">
                        {targetMeta?.label || asp.target_level}
                      </span>
                      <span className="text-xs text-zinc-600 px-2 py-0.5 rounded bg-zinc-50 border border-zinc-200">
                        {asp.category?.category_name}
                      </span>

                      {latestDisp && activeView === 'active' && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
                          <ArrowRightLeft size={11} strokeWidth={1.5} />
                          <span>Disposisi dari {fromMeta?.label || latestDisp.from_level}</span>
                        </span>
                      )}

                      {activeView === 'transferred' && (
                        <span className="inline-flex items-center gap-1 text-xs font-mono text-zinc-600 bg-zinc-100 border border-zinc-200 px-2 py-0.5 rounded">
                          Dioper ke {targetMeta?.label || asp.target_level} (Read-only)
                        </span>
                      )}

                      {isAnon ? (
                        <span className="inline-flex items-center gap-1 text-xs text-[#004A6B] px-2 py-0.5 rounded border border-[#BFD8E3] bg-[#F0F7FA] font-mono">
                          <EyeOff size={12} strokeWidth={1.5} />
                          <span>Mahasiswa (Anonim)</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-zinc-700 px-2 py-0.5 rounded border border-zinc-200 bg-zinc-50">
                          <UserCheck size={12} strokeWidth={1.5} />
                          <span>{asp.user?.name} ({asp.user?.nim_nip})</span>
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-semibold text-zinc-950 group-hover:text-[#004A6B] transition-colors break-words [overflow-wrap:anywhere]">
                      {asp.title}
                    </h3>
                    <p className="text-xs text-zinc-600 line-clamp-2 leading-relaxed break-words [overflow-wrap:anywhere]">
                      {asp.description}
                    </p>
                  </div>

                  {/* Right Status & Action */}
                  <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-zinc-100">
                    <div className="text-left lg:text-right">
                      <StatusBadge status={asp.current_status} size="md" />
                      <p className="text-xs font-mono text-zinc-400 mt-1 tabular-nums">
                        {formatDate(asp.created_at)}
                      </p>
                    </div>

                    <div className="w-7 h-7 rounded-lg border border-zinc-200 group-hover:bg-[#004A6B] text-zinc-400 group-hover:text-white group-hover:border-[#004A6B] flex items-center justify-center transition-colors">
                      <ChevronRight size={14} strokeWidth={1.5} />
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
