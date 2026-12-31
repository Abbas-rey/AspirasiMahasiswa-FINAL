'use client';

import React, { useState, useEffect, useDeferredValue, useMemo, useRef } from 'react';
import {
  UserPlus,
  Upload,
  RefreshCw,
  Trash2,
  KeyRound,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  Download,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { TARGET_LEVEL_LABELS } from '@/lib/constants';
import { fetchAuthMe } from '@/lib/client-auth';
import { Role, TargetLevel } from '@prisma/client';

const USERS_PER_PAGE = 25;

interface CsvPreviewRow {
  rowNumber: number;
  nim_nip: string;
  name: string;
  email: string | null;
  role: Role;
  scope_level: TargetLevel | null;
  valid: boolean;
  errors: string[];
}

export default function AdminDashboard() {
  const [currentAdminId, setCurrentAdminId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'stats' | 'users'>('stats');
  const [stats, setStats] = useState<any | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [usersError, setUsersError] = useState<string | null>(null);

  const usersLoadedRef = useRef(false);

  // User list filters, pagination & bulk selection
  const [searchUser, setSearchUser] = useState('');
  const deferredSearchUser = useDeferredValue(searchUser);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [userPage, setUserPage] = useState(1);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Add User Form
  const [newNimNip, setNewNimNip] = useState('');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<Role>('MAHASISWA');
  const [newScope, setNewScope] = useState<TargetLevel>('JURUSAN');
  const [customPassword, setCustomPassword] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [addModalError, setAddModalError] = useState<string | null>(null);

  // Bulk Import CSV + Preview state
  const [bulkCsv, setBulkCsv] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [csvPreviewError, setCsvPreviewError] = useState<string | null>(null);
  const [csvPreviewRows, setCsvPreviewRows] = useState<CsvPreviewRow[] | null>(null);
  const [csvPreviewSummary, setCsvPreviewSummary] = useState<{
    total: number;
    valid: number;
    invalid: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetchAuthMe().then((result) => {
      if (active && result.ok && result.user?.id) {
        setCurrentAdminId(result.user.id);
      }
    });
    fetchStats();
    return () => {
      active = false;
    };
  }, []);

  // Lazy load users only when the Users tab is opened for the first time
  useEffect(() => {
    if (activeTab === 'users' && !usersLoadedRef.current) {
      usersLoadedRef.current = true;
      fetchUsers();
    }
  }, [activeTab]);

  // Reset pagination whenever search or role filter changes
  useEffect(() => {
    setUserPage(1);
  }, [searchUser, roleFilter]);

  const fetchStats = async () => {
    setLoadingStats(true);
    setStatsError(null);
    try {
      const res = await fetch('/api/admin/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
      } else {
        const eData = await res.json().catch(() => null);
        setStatsError(eData?.error || 'Gagal memuat statistik dari server.');
      }
    } catch (err) {
      console.error('Fetch stats error:', err);
      setStatsError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchUsers = async () => {
    setLoadingUsers(true);
    setUsersError(null);
    try {
      const res = await fetch('/api/admin/users');
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
        usersLoadedRef.current = true;
      } else {
        const eData = await res.json().catch(() => null);
        setUsersError(eData?.error || 'Gagal memuat daftar pengguna dari server.');
      }
    } catch (err) {
      console.error('Fetch users error:', err);
      setUsersError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
    } finally {
      setLoadingUsers(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = deferredSearchUser.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        (u.nim_nip || '').toLowerCase().includes(q) ||
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
      );
    });
  }, [users, deferredSearchUser, roleFilter]);

  const totalUserPages = Math.max(1, Math.ceil(filteredUsers.length / USERS_PER_PAGE));
  const safeUserPage = Math.min(userPage, totalUserPages);
  const paginatedUsers = useMemo(() => {
    const start = (safeUserPage - 1) * USERS_PER_PAGE;
    return filteredUsers.slice(start, start + USERS_PER_PAGE);
  }, [filteredUsers, safeUserPage]);

  const userRangeStart = filteredUsers.length > 0 ? (safeUserPage - 1) * USERS_PER_PAGE + 1 : 0;
  const userRangeEnd = Math.min(safeUserPage * USERS_PER_PAGE, filteredUsers.length);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    setAddModalError(null);
    setActionNotice(null);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nim_nip: newNimNip,
          name: newName,
          email: newEmail,
          role: newRole,
          scope_level: newRole === 'AKADEMISI' ? newScope : null,
          custom_password: customPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menambahkan user');

      setShowAddModal(false);
      setAddModalError(null);
      setNewNimNip('');
      setNewName('');
      setNewEmail('');
      setCustomPassword('');
      setActionNotice({ type: 'success', message: data.message });
      fetchUsers();
      fetchStats();
    } catch (err: any) {
      setAddModalError(err.message || 'Gagal menambahkan user');
    } finally {
      setAddLoading(false);
    }
  };

  const handlePreviewCsv = async (contentToParse?: string) => {
    const csvText = contentToParse !== undefined ? contentToParse : bulkCsv;
    if (!csvText.trim()) return;

    setPreviewLoading(true);
    setCsvPreviewError(null);
    setCsvPreviewRows(null);
    setCsvPreviewSummary(null);

    try {
      const res = await fetch('/api/admin/users/bulk-import/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csv_content: csvText }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mem-parsing CSV.');
      }
      setCsvPreviewRows(data.rows || []);
      setCsvPreviewSummary(data.summary || null);
    } catch (err: any) {
      setCsvPreviewError(err.message || 'Gagal membaca data CSV.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkCsv.trim()) return;

    // If preview has not been loaded yet, run preview first so admin verifies parsed rows
    if (!csvPreviewRows) {
      await handlePreviewCsv();
      return;
    }

    const validRows = csvPreviewRows.filter((r) => r.valid);
    if (validRows.length === 0) {
      setCsvPreviewError('Tidak ada baris valid untuk diimpor.');
      return;
    }

    setBulkLoading(true);
    setActionNotice(null);

    try {
      const res = await fetch('/api/admin/users/bulk-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          users: validRows.map((r) => ({
            nim_nip: r.nim_nip,
            name: r.name,
            email: r.email,
            role: r.role,
            scope_level: r.scope_level,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengimpor user');

      setShowBulkModal(false);
      setBulkCsv('');
      setCsvPreviewRows(null);
      setCsvPreviewSummary(null);
      setCsvPreviewError(null);
      setActionNotice({ type: 'success', message: data.message });
      fetchUsers();
      fetchStats();
    } catch (err: any) {
      setCsvPreviewError(err.message || 'Gagal memproses impor massal.');
    } finally {
      setBulkLoading(false);
    }
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setBulkCsv(text);
      handlePreviewCsv(text);
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleDownloadCsvTemplate = () => {
    const template = `nim_nip,nama,email,role,unit\n198001012010011001,"Abbas, S.Kom., M.I.Kom., Ph.D.",abbas@kampus.ac.id,AKADEMISI,JURUSAN\n1251420101,Budi Santoso,budi@mhs.uinjkt.ac.id,MAHASISWA,\n198801012015011005,"Dr. Siti Aminah, M.T.",siti@uinjkt.ac.id,AKADEMISI,FAKULTAS`;
    const blob = new Blob(['\uFEFF' + template], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'template-impor-user-asma.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleBulkDelete = async () => {
    if (selectedUserIds.length === 0) return;
    setBulkDeleting(true);
    setActionNotice(null);

    try {
      const res = await fetch('/api/admin/users/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedUserIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus pengguna terpilih.');

      setSelectedUserIds([]);
      setShowBulkDeleteModal(false);
      setActionNotice({ type: 'success', message: data.message });
      fetchUsers();
      fetchStats();
    } catch (err: any) {
      setActionNotice({ type: 'error', message: err.message });
      setShowBulkDeleteModal(false);
    } finally {
      setBulkDeleting(false);
    }
  };

  const selectableUsers = paginatedUsers.filter((u) => u.id !== currentAdminId);
  const allSelectableChecked =
    selectableUsers.length > 0 &&
    selectableUsers.every((u) => selectedUserIds.includes(u.id));

  const toggleSelectAll = () => {
    if (allSelectableChecked) {
      const visibleIds = new Set(selectableUsers.map((u) => u.id));
      setSelectedUserIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      const merged = new Set([...selectedUserIds, ...selectableUsers.map((u) => u.id)]);
      setSelectedUserIds(Array.from(merged));
    }
  };

  const toggleSelectRow = (id: string) => {
    if (id === currentAdminId) return;
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleResetPassword = async (id: string, name: string) => {
    if (!confirm(`Reset password untuk "${name}" ke default?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset_password' }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mereset password');

      setActionNotice({ type: 'success', message: data.message });
      fetchUsers();
    } catch (err: any) {
      setActionNotice({ type: 'error', message: err.message });
    }
  };

  const handleDeleteUser = async (id: string, name: string) => {
    if (!confirm(`Hapus pengguna "${name}" secara permanen? Data riwayat aspirasi miliknya akan ikut terhapus.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus user');

      setSelectedUserIds((prev) => prev.filter((item) => item !== id));
      setActionNotice({ type: 'success', message: data.message });
      fetchUsers();
      fetchStats();
    } catch (err: any) {
      setActionNotice({ type: 'error', message: err.message });
    }
  };

  const sampleCsvExample = `nim_nip,nama,email,role,unit
198001012010011001,"Abbas, S.Kom., M.I.Kom., Ph.D.",abbas@kampus.ac.id,AKADEMISI,JURUSAN
1251420101,Budi Santoso,budi@mhs.uinjkt.ac.id,MAHASISWA,
198801012015011005,"Dr. Ahmad Fauzi, M.Kom.",fauzi@uinjkt.ac.id,AKADEMISI,FAKULTAS`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Header */}
      <div className="border border-zinc-200 bg-white rounded-xl p-6 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-xs font-mono text-[#004A6B] block mb-1 font-medium">
            Dasbor admin
          </span>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
            Administrasi Sistem
          </h1>
          <p className="text-sm text-zinc-600 mt-1 max-w-xl">
            Kelola operasional pengguna, statistik pelaporan, dan pemeliharaan akun civitas akademika.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-zinc-100 p-1 rounded-lg border border-zinc-200 shrink-0">
          <button
            onClick={() => setActiveTab('stats')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'stats'
                ? 'bg-[#004A6B] text-white'
                : 'text-zinc-600 hover:text-[#004A6B]'
            }`}
          >
            Statistik sistem
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'users'
                ? 'bg-[#004A6B] text-white'
                : 'text-zinc-600 hover:text-[#004A6B]'
            }`}
          >
            Manajemen pengguna
          </button>
        </div>
      </div>

      {/* Global Notice Alert */}
      {actionNotice && (
        <div
          role={actionNotice.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`mb-6 p-3.5 rounded-lg border flex items-center justify-between gap-3 text-xs ${
            actionNotice.type === 'success'
              ? 'bg-[#F0F7FA] border-[#BFD8E3] text-[#004A6B]'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionNotice.type === 'success' ? (
              <CheckCircle2 size={15} strokeWidth={1.5} className="shrink-0 text-[#004A6B]" />
            ) : (
              <AlertCircle size={15} strokeWidth={1.5} className="shrink-0 text-red-600" />
            )}
            <span>{actionNotice.message}</span>
          </div>
          <button
            onClick={() => setActionNotice(null)}
            aria-label="Tutup notifikasi"
            className="text-zinc-500 hover:text-zinc-900 p-1 transition-colors"
          >
            <X size={14} strokeWidth={1.5} />
          </button>
        </div>
      )}

      {/* TAB 1: RINGKASAN STATISTIK */}
      {activeTab === 'stats' && (
        <div className="space-y-6">
          {statsError && (
            <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-red-900">
                <AlertCircle size={16} strokeWidth={1.5} className="shrink-0 text-red-600" />
                <span>{statsError}</span>
              </div>
              <button
                type="button"
                onClick={fetchStats}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#004A6B] text-white text-xs font-medium hover:bg-[#00364E] transition-colors shrink-0"
              >
                <RefreshCw size={12} strokeWidth={1.5} />
                <span>Coba lagi</span>
              </button>
            </div>
          )}
          {/* 4 Main Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl p-5 border border-zinc-200">
              <span className="text-xs font-mono text-zinc-500 block mb-2">
                Total pengguna
              </span>
              <p className="text-3xl font-semibold font-mono tabular-nums text-zinc-950">
                {stats?.users?.total || 0}
              </p>
              <div className="mt-3 pt-3 border-t border-zinc-100 flex items-center justify-between text-xs font-mono text-zinc-500">
                <span>Mhs: {stats?.users?.mahasiswa || 0}</span>
                <span>Dosen: {stats?.users?.akademisi || 0}</span>
                <span>Admin: {stats?.users?.admin || 0}</span>
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 border border-zinc-200">
              <span className="text-xs font-mono text-zinc-500 block mb-2">
                Aspirasi masuk
              </span>
              <p className="text-3xl font-semibold font-mono tabular-nums text-zinc-950">
                {stats?.aspirations?.total || 0}
              </p>
              <div className="mt-3 pt-3 border-t border-zinc-100 flex items-center justify-between text-xs font-mono text-zinc-500 tabular-nums">
                <span>Diajukan: <strong className="font-semibold text-zinc-800">{stats?.aspirations?.diterima || 0}</strong></span>
                <span>Dialihkan: <strong className="font-semibold text-sky-800">{stats?.aspirations?.dialihkan || 0}</strong></span>
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 border border-zinc-200">
              <span className="text-xs font-mono text-zinc-500 block mb-2">
                Dalam penanganan
              </span>
              <p className="text-3xl font-semibold font-mono tabular-nums text-zinc-950">
                {(stats?.aspirations?.diproses || 0) + (stats?.aspirations?.ditindaklanjuti || 0)}
              </p>
              <div className="mt-3 pt-3 border-t border-zinc-100 flex items-center justify-between text-xs font-mono text-zinc-500 tabular-nums">
                <span>Diproses: {stats?.aspirations?.diproses || 0}</span>
                <span>Tindak lanjut: {stats?.aspirations?.ditindaklanjuti || 0}</span>
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 border border-zinc-200">
              <span className="text-xs font-mono text-zinc-500 block mb-2">
                Tuntas / Ditolak
              </span>
              <p className="text-3xl font-semibold font-mono tabular-nums text-[#004A6B]">
                {stats?.aspirations?.selesai || 0}
              </p>
              <div className="mt-3 pt-3 border-t border-zinc-100 flex items-center justify-between text-xs font-mono text-zinc-500 tabular-nums">
                <span>Rasio: {stats?.aspirations?.total ? Math.round((stats.aspirations.selesai / stats.aspirations.total) * 100) : 0}%</span>
                <span>Ditolak: {stats?.aspirations?.ditolak || 0}</span>
              </div>
            </div>
          </div>

          {/* Breakdown: Target Levels & Categories */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Target Levels */}
            <div className="bg-white rounded-xl p-5 border border-zinc-200">
              <span className="text-xs font-mono text-zinc-500 block mb-4">
                Distribusi aspirasi per tingkat tujuan
              </span>

              <div className="space-y-4">
                {[
                  {
                    name: 'Jurusan / Program Studi',
                    count: stats?.targets?.jurusan || 0,
                    barClass: 'bg-[#8CB9CC]',
                  },
                  {
                    name: 'Tingkat Fakultas',
                    count: stats?.targets?.fakultas || 0,
                    barClass: 'bg-[#4D93B3]',
                  },
                  {
                    name: 'Tingkat Universitas',
                    count: stats?.targets?.universitas || 0,
                    barClass: 'bg-[#004A6B]',
                  },
                ].map((item) => {
                  const total = stats?.aspirations?.total || 1;
                  const pct = Math.round((item.count / total) * 100);
                  return (
                    <div key={item.name} className="space-y-1.5">
                      <div className="flex justify-between text-xs text-zinc-700">
                        <span>{item.name}</span>
                        <span className="font-mono tabular-nums">{item.count} ({pct}%)</span>
                      </div>
                      <div className="h-2 w-full bg-zinc-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-[width] duration-300 ${item.barClass}`}
                          style={{ width: `${Math.max(pct, item.count > 0 ? 5 : 0)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Categories */}
            <div className="bg-white rounded-xl p-5 border border-zinc-200">
              <span className="text-xs font-mono text-zinc-500 block mb-4">
                Distribusi aspirasi per kategori
              </span>

              <div className="grid grid-cols-2 gap-2.5">
                {stats?.categories?.map((cat: any) => (
                  <div
                    key={cat.id}
                    className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs font-medium text-zinc-900">{cat.name}</p>
                      <span className="text-xs font-mono text-zinc-400">ID: {cat.id}</span>
                    </div>
                    <span className="text-sm font-mono font-semibold tabular-nums text-zinc-900 bg-white px-2 py-0.5 rounded border border-zinc-200">
                      {cat.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MANAJEMEN PENGGUNA (CRUD) */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          {/* Action Row */}
          <div className="bg-white rounded-xl p-3 border border-zinc-200 flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3 w-full md:w-auto">
              {/* Search */}
              <div className="relative flex-1 sm:w-72">
                <Search size={15} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={searchUser}
                  onChange={(e) => setSearchUser(e.target.value)}
                  placeholder="Cari NIM, NIP, atau nama"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-200 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#004A6B] transition-colors"
                />
              </div>

              {/* Role filter */}
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-zinc-200 text-xs text-zinc-800 bg-white focus:outline-none focus:border-[#004A6B] transition-colors"
              >
                <option value="ALL">Semua role</option>
                <option value="MAHASISWA">Mahasiswa</option>
                <option value="AKADEMISI">Akademisi / Dosen</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>

            {/* CTA Buttons */}
            <div className="flex items-center gap-2 w-full md:w-auto justify-end">
              <button
                type="button"
                onClick={fetchUsers}
                disabled={loadingUsers}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw size={13} strokeWidth={1.5} className={loadingUsers ? 'animate-spin' : ''} />
                <span>Segarkan</span>
              </button>
              <button
                onClick={() => setShowBulkModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-300 bg-white hover:bg-[#F0F7FA] hover:border-[#004A6B] text-[#004A6B] text-xs font-semibold transition-colors cursor-pointer"
              >
                <Upload size={13} strokeWidth={1.5} />
                <span>Bulk import</span>
              </button>
              <button
                onClick={() => {
                  setAddModalError(null);
                  setShowAddModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <UserPlus size={13} strokeWidth={1.5} />
                <span>Tambah pengguna</span>
              </button>
            </div>
          </div>

          {/* Bulk Selection Action Bar */}
          {selectedUserIds.length > 0 && (
            <div className="p-3 rounded-xl bg-[#F0F7FA] border border-[#BFD8E3] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[#004A6B]">
                <span className="font-semibold tabular-nums">
                  {selectedUserIds.length} pengguna terpilih
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedUserIds([])}
                  className="underline text-zinc-600 hover:text-zinc-900 font-medium"
                >
                  Batalkan pilihan
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkDeleteModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Trash2 size={13} strokeWidth={1.5} />
                <span>Hapus Terpilih ({selectedUserIds.length})</span>
              </button>
            </div>
          )}

          {/* User Table */}
          <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-zinc-600">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-mono text-zinc-500">
                  <tr>
                    <th className="py-3 pl-4 pr-2 w-10">
                      <input
                        type="checkbox"
                        aria-label="Pilih semua pengguna yang tampil"
                        checked={allSelectableChecked}
                        onChange={toggleSelectAll}
                        disabled={selectableUsers.length === 0}
                        className="w-4 h-4 rounded border-zinc-300 accent-[#004A6B] cursor-pointer disabled:cursor-not-allowed"
                      />
                    </th>
                    <th className="py-3 px-4 font-medium">NIM / NIP</th>
                    <th className="py-3 px-4 font-medium">Nama lengkap</th>
                    <th className="py-3 px-4 font-medium">Role & Unit</th>
                    <th className="py-3 px-4 font-medium">Password default</th>
                    <th className="py-3 px-4 font-medium">Aktivitas</th>
                    <th className="py-3 px-4 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {loadingUsers ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-zinc-400 font-mono">
                        Memuat data pengguna
                      </td>
                    </tr>
                  ) : usersError ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <AlertCircle size={20} strokeWidth={1.5} className="text-red-600" />
                          <span className="text-xs text-red-900">{usersError}</span>
                          <button
                            type="button"
                            onClick={fetchUsers}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#004A6B] text-white text-xs font-medium hover:bg-[#00364E] transition-colors"
                          >
                            <RefreshCw size={12} strokeWidth={1.5} />
                            <span>Coba lagi</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-zinc-400">
                        Tidak ada pengguna yang cocok.
                      </td>
                    </tr>
                  ) : (
                    paginatedUsers.map((u) => {
                      const defaultPass = `Uin${u.nim_nip}`;
                      const isSelf = u.id === currentAdminId;
                      const isChecked = selectedUserIds.includes(u.id);
                      return (
                        <tr
                          key={u.id}
                          className={`transition-colors ${
                            isChecked ? 'bg-[#F0F7FA]/60' : 'hover:bg-zinc-50'
                          }`}
                        >
                          <td className="py-3 pl-4 pr-2">
                            <input
                              type="checkbox"
                              aria-label={`Pilih ${u.name}`}
                              checked={isChecked}
                              disabled={isSelf}
                              title={isSelf ? 'Akun Anda sendiri tidak dapat dihapus' : `Pilih ${u.name}`}
                              onChange={() => toggleSelectRow(u.id)}
                              className="w-4 h-4 rounded border-zinc-300 accent-[#004A6B] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            />
                          </td>
                          <td className="py-3 px-4 font-mono font-medium text-zinc-900 tabular-nums">
                            {u.nim_nip}
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-medium text-zinc-900 block">
                              {u.name}
                              {isSelf && (
                                <span className="ml-1.5 text-xs font-mono text-[#004A6B] bg-[#F0F7FA] border border-[#BFD8E3] px-1.5 py-0.5 rounded">
                                  Anda
                                </span>
                              )}
                            </span>
                            <span className="text-xs text-zinc-400 font-mono">{u.email || 'Tanpa email'}</span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-block text-xs font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-800 border border-zinc-200">
                              {u.role}
                            </span>
                            {u.scope_level && (
                              <span className="block text-xs text-zinc-500 mt-0.5">
                                Unit: {TARGET_LEVEL_LABELS[u.scope_level as TargetLevel]?.label}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-zinc-500">
                            <code>{defaultPass}</code>
                            {u.must_change_pwd && (
                              <span className="block text-xs text-zinc-400 mt-0.5">
                                · Belum ganti password
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-zinc-500 font-mono text-xs tabular-nums">
                            {u.role === 'MAHASISWA' ? (
                              <span>{u._count?.aspirations || 0} aspirasi</span>
                            ) : (
                              <span>{u._count?.responses || 0} tanggapan</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => handleResetPassword(u.id, u.name)}
                                title="Reset password ke default"
                                className="p-1.5 rounded-md text-zinc-400 hover:text-[#004A6B] hover:bg-zinc-100 transition-colors"
                              >
                                <KeyRound size={14} strokeWidth={1.5} />
                              </button>
                              <button
                                onClick={() => handleDeleteUser(u.id, u.name)}
                                disabled={isSelf}
                                aria-label={isSelf ? 'Akun Anda sendiri tidak dapat dihapus' : `Hapus pengguna ${u.name}`}
                                title={isSelf ? 'Akun Anda sendiri tidak dapat dihapus' : 'Hapus pengguna'}
                                className="p-1.5 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:text-zinc-400 disabled:hover:bg-transparent"
                              >
                                <Trash2 size={14} strokeWidth={1.5} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            {!loadingUsers && !usersError && filteredUsers.length > 0 && (
              <div className="px-4 py-3 border-t border-zinc-200 bg-zinc-50/70 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-mono text-zinc-500 tabular-nums">
                  Menampilkan {userRangeStart}–{userRangeEnd} dari {filteredUsers.length} pengguna
                </span>
                {totalUserPages > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                      disabled={safeUserPage <= 1}
                      aria-label="Halaman pengguna sebelumnya"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:border-zinc-400 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                    >
                      <ChevronLeft size={13} />
                      Sebelumnya
                    </button>
                    <span className="text-xs font-mono text-zinc-500 tabular-nums">
                      {safeUserPage} / {totalUserPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => setUserPage((p) => Math.min(totalUserPages, p + 1))}
                      disabled={safeUserPage >= totalUserPages}
                      aria-label="Halaman pengguna berikutnya"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:border-zinc-400 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                    >
                      Berikutnya
                      <ChevronRight size={13} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 1: TAMBAH USER BARU */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/45">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 border border-zinc-200 shadow-card-hover">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 mb-4">
              <h3 className="text-sm font-semibold text-zinc-900">Tambah pengguna baru</h3>
              <button
                onClick={() => {
                  setAddModalError(null);
                  setShowAddModal(false);
                }}
                className="w-7 h-7 rounded-lg border border-zinc-200 hover:bg-zinc-100 text-zinc-600 flex items-center justify-center text-xs transition-colors"
              >
                <X size={14} strokeWidth={1.5} />
              </button>
            </div>

            {addModalError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2"
              >
                <AlertCircle size={15} strokeWidth={1.5} className="shrink-0 text-red-600 mt-0.5" />
                <span>{addModalError}</span>
              </div>
            )}

            <form onSubmit={handleAddUser} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-zinc-900 mb-1.5">
                  Pilih role pengguna
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewRole('MAHASISWA')}
                    className={`py-2 rounded-lg border text-center font-medium transition-colors ${
                      newRole === 'MAHASISWA'
                        ? 'border-[#004A6B] bg-[#004A6B] text-white'
                        : 'border-zinc-300 text-zinc-800 hover:bg-zinc-50'
                    }`}
                  >
                    Mahasiswa
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewRole('AKADEMISI')}
                    className={`py-2 rounded-lg border text-center font-medium transition-colors ${
                      newRole === 'AKADEMISI'
                        ? 'border-[#004A6B] bg-[#004A6B] text-white'
                        : 'border-zinc-300 text-zinc-800 hover:bg-zinc-50'
                    }`}
                  >
                    Akademisi / Dosen
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-zinc-900 mb-1.5">
                  {newRole === 'MAHASISWA' ? 'NIM Mahasiswa' : 'NIP Dosen / Staf'} <span className="text-red-600 font-semibold">*</span>
                </label>
                <input
                  type="text"
                  value={newNimNip}
                  onChange={(e) => setNewNimNip(e.target.value)}
                  placeholder={newRole === 'MAHASISWA' ? 'Contoh: 1251420044' : 'Contoh: 19850315'}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 transition-colors"
                />
              </div>

              <div>
                <label className="block font-semibold text-zinc-900 mb-1.5">
                  Nama lengkap civitas <span className="text-red-600 font-semibold">*</span>
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nama lengkap beserta gelar"
                  required
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 transition-colors"
                />
              </div>

              {newRole === 'AKADEMISI' && (
                <div>
                  <label className="block font-semibold text-zinc-900 mb-1.5">
                    Lingkup peninjauan (scope)
                  </label>
                  <select
                    value={newScope}
                    onChange={(e) => setNewScope(e.target.value as TargetLevel)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 transition-colors"
                  >
                    <option value="JURUSAN">Jurusan / Program Studi</option>
                    <option value="FAKULTAS">Fakultas</option>
                    <option value="UNIVERSITAS">Universitas</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block font-semibold text-zinc-900 mb-1.5">
                  Email kampus (opsional)
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="user@uinjkt.ac.id"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 transition-colors"
                />
              </div>

              <div>
                <label className="block font-semibold text-zinc-900 mb-1.5">
                  Password awal
                </label>
                <input
                  type="text"
                  value={customPassword}
                  onChange={(e) => setCustomPassword(e.target.value)}
                  placeholder={`Default otomatis: Uin${newNimNip || '<NIM/NIP>'}`}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 transition-colors"
                />
                <p className="text-xs text-zinc-600 mt-1 font-mono font-medium">
                  Kosongkan untuk menggunakan format default sistem (<code>Uin&lt;NIM/NIP&gt;</code>).
                </p>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-zinc-200 text-zinc-600 font-medium hover:bg-zinc-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={addLoading}
                  className="px-4 py-1.5 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white font-semibold transition-colors disabled:opacity-60"
                >
                  {addLoading ? 'Menyimpan' : 'Simpan pengguna'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: IMPOR USER DARI CSV (RFC 4180 + PREVIEW) */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/45">
          <div className="bg-white rounded-xl max-w-3xl w-full p-6 border border-zinc-200 shadow-card-hover max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 mb-3">
              <div className="flex items-center gap-2">
                <FileSpreadsheet size={16} strokeWidth={1.5} className="text-[#004A6B]" />
                <h3 className="text-sm font-semibold text-zinc-950">Impor User dari CSV</h3>
              </div>
              <button
                onClick={() => {
                  setShowBulkModal(false);
                  setCsvPreviewRows(null);
                  setCsvPreviewSummary(null);
                  setCsvPreviewError(null);
                }}
                className="w-7 h-7 rounded-lg border border-zinc-200 hover:bg-zinc-100 text-zinc-600 flex items-center justify-center text-xs transition-colors"
              >
                <X size={14} strokeWidth={1.5} />
              </button>
            </div>

            {/* Helper Copy sesuai spesifikasi */}
            <div className="p-3.5 rounded-lg bg-[#F0F7FA] border border-[#BFD8E3] text-xs text-zinc-800 space-y-1.5 mb-4">
              <p className="font-semibold text-[#004A6B]">Panduan Format CSV (UTF-8)</p>
              <ul className="list-disc pl-4 space-y-1 text-zinc-700 leading-relaxed">
                <li>Gunakan file berformat <code className="font-mono">.csv</code> (UTF-8) sesuai template yang disediakan.</li>
                <li>Jika nama mengandung gelar dengan tanda koma (contoh: <code className="font-mono">Abbas, S.Kom., M.I.Kom., Ph.D.</code>), tulis seperti biasa di Excel atau Google Sheets lalu simpan sebagai CSV. Tanda kutip akan ditambahkan otomatis saat ekspor.</li>
                <li>Jika mengedit file CSV secara manual lewat editor teks, apit nama yang mengandung koma dengan tanda kutip ganda, misalnya: <code className="font-mono">&quot;Abbas, S.Kom., M.I.Kom., Ph.D.&quot;</code>.</li>
              </ul>
              <p className="text-xs font-mono text-zinc-600 pt-1">
                Password default otomatis diset ke <code>Uin&lt;NIM/NIP&gt;</code>.
              </p>
            </div>

            {csvPreviewError && (
              <div role="alert" className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs flex items-center gap-2">
                <AlertCircle size={15} strokeWidth={1.5} className="shrink-0 text-red-600" />
                <span>{csvPreviewError}</span>
              </div>
            )}

            <form onSubmit={handleBulkImport} className="space-y-4 text-xs">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <label className="font-semibold text-zinc-900">
                    Unggah file .csv atau tempel data CSV
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 font-medium cursor-pointer transition-colors">
                      <Upload size={12} strokeWidth={1.5} />
                      <span>Pilih file .csv</span>
                      <input
                        type="file"
                        accept=".csv,text/csv"
                        onChange={handleCsvFileUpload}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleDownloadCsvTemplate}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-300 bg-white hover:bg-zinc-50 text-[#004A6B] font-medium transition-colors"
                    >
                      <Download size={12} strokeWidth={1.5} />
                      <span>Unduh template CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBulkCsv(sampleCsvExample);
                        handlePreviewCsv(sampleCsvExample);
                      }}
                      className="text-[#004A6B] hover:text-[#00364E] underline font-semibold"
                    >
                      Gunakan contoh
                    </button>
                  </div>
                </div>
                <textarea
                  rows={5}
                  value={bulkCsv}
                  onChange={(e) => {
                    setBulkCsv(e.target.value);
                    setCsvPreviewRows(null);
                    setCsvPreviewSummary(null);
                  }}
                  placeholder={`nim_nip,nama,email,role,unit\n198001012010011001,"Abbas, S.Kom., M.I.Kom., Ph.D.",abbas@kampus.ac.id,AKADEMISI,JURUSAN\n1251420101,Budi Santoso,budi@mhs.uinjkt.ac.id,MAHASISWA,`}
                  className="w-full font-mono text-xs px-3 py-2 rounded-lg border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 resize-y leading-normal transition-colors"
                />
              </div>

              {/* Preview Table */}
              {csvPreviewSummary && csvPreviewRows && (
                <div className="space-y-2.5 border border-zinc-200 rounded-lg p-3 bg-zinc-50/70">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-900">
                      Preview Hasil Parsing CSV ({csvPreviewSummary.total} baris)
                    </span>
                    <div className="flex items-center gap-2 font-mono">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-900 border border-emerald-200 tabular-nums">
                        {csvPreviewSummary.valid} Valid
                      </span>
                      <span className="px-2 py-0.5 rounded bg-red-50 text-red-900 border border-red-200 tabular-nums">
                        {csvPreviewSummary.invalid} Bermasalah
                      </span>
                    </div>
                  </div>

                  <div className="max-h-56 overflow-auto rounded-lg border border-zinc-200 bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-zinc-50 border-b border-zinc-200 font-mono text-zinc-500">
                        <tr>
                          <th className="py-2 px-3 font-medium">Baris</th>
                          <th className="py-2 px-3 font-medium">NIM / NIP</th>
                          <th className="py-2 px-3 font-medium">Nama</th>
                          <th className="py-2 px-3 font-medium">Email</th>
                          <th className="py-2 px-3 font-medium">Role / Unit</th>
                          <th className="py-2 px-3 font-medium">Status & Keterangan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {csvPreviewRows.map((row) => (
                          <tr key={row.rowNumber} className={row.valid ? '' : 'bg-red-50/40'}>
                            <td className="py-2 px-3 font-mono text-zinc-500 tabular-nums">
                              {row.rowNumber}
                            </td>
                            <td className="py-2 px-3 font-mono text-zinc-900 tabular-nums">
                              {row.nim_nip || '—'}
                            </td>
                            <td className="py-2 px-3 font-medium text-zinc-900">
                              {row.name || '—'}
                            </td>
                            <td className="py-2 px-3 font-mono text-zinc-600">
                              {row.email || '—'}
                            </td>
                            <td className="py-2 px-3 font-mono text-zinc-700">
                              {row.role}
                              {row.scope_level ? ` (${row.scope_level})` : ''}
                            </td>
                            <td className="py-2 px-3">
                              {row.valid ? (
                                <span className="inline-flex items-center gap-1 text-emerald-800 font-medium">
                                  <CheckCircle2 size={12} strokeWidth={1.5} />
                                  <span>Siap impor</span>
                                </span>
                              ) : (
                                <span className="text-red-700 font-medium">
                                  Baris {row.rowNumber}: {row.errors[0]}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowBulkModal(false);
                    setCsvPreviewRows(null);
                    setCsvPreviewSummary(null);
                    setCsvPreviewError(null);
                  }}
                  className="px-3.5 py-2 rounded-lg border border-zinc-200 text-zinc-600 font-medium hover:bg-zinc-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => handlePreviewCsv()}
                  disabled={previewLoading || !bulkCsv.trim()}
                  className="px-4 py-2 rounded-lg border border-[#004A6B] text-[#004A6B] hover:bg-[#F0F7FA] font-semibold transition-colors disabled:opacity-50"
                >
                  {previewLoading ? 'Memeriksa' : 'Periksa & Preview Data'}
                </button>
                <button
                  type="submit"
                  disabled={
                    bulkLoading ||
                    !bulkCsv.trim() ||
                    (csvPreviewSummary !== null && csvPreviewSummary.valid === 0)
                  }
                  className="px-4 py-2 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white font-semibold transition-colors disabled:opacity-50"
                >
                  {bulkLoading
                    ? 'Mengimpor'
                    : csvPreviewSummary
                    ? `Impor ${csvPreviewSummary.valid} User Valid`
                    : 'Preview Sebelum Impor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: KONFIRMASI HAPUS MASSAL USER */}
      {showBulkDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/45">
          <div className="bg-white rounded-xl max-w-md w-full p-6 border border-zinc-200 shadow-card-hover">
            <div className="w-10 h-10 rounded-lg bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 size={18} strokeWidth={1.5} />
            </div>
            <div className="text-center mb-5">
              <h3 className="text-base font-semibold text-zinc-950">
                Hapus {selectedUserIds.length} Pengguna Terpilih?
              </h3>
              <p className="text-xs text-zinc-600 mt-1.5 leading-relaxed">
                Tindakan ini akan menghapus akun yang dipilih secara permanen beserta aspirasi dan sesi login terkait. Riwayat tanggapan akademisi pada tiket yang sudah berjalan tetap terjaga.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowBulkDeleteModal(false)}
                disabled={bulkDeleting}
                className="flex-1 py-2.5 px-3 rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 text-xs font-medium transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleBulkDelete}
                disabled={bulkDeleting}
                className="flex-1 py-2.5 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <Trash2 size={13} strokeWidth={1.5} />
                <span>{bulkDeleting ? 'Menghapus' : `Ya, Hapus ${selectedUserIds.length} User`}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
