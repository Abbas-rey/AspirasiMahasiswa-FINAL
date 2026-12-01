'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  User,
  Lock,
  UploadCloud,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Check,
  X,
  ShieldCheck,
} from 'lucide-react';
import { TARGET_LEVEL_LABELS } from '@/lib/constants';
import { validatePasswordRules } from '@/lib/utils';
import { TargetLevel } from '@prisma/client';

export default function ProfilPage() {
  const [user, setUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Profile fields (only name & avatar are user-editable)
  const [name, setName] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Password update state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdSuccess, setPwdSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/profile');
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setName(data.user.name || '');
        setAvatarPreview(data.user.avatar_url || null);
      } else {
        setProfileError('Gagal memuat data profil.');
      }
    } catch {
      setProfileError('Tidak dapat terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileError(null);

    const lower = file.name.toLowerCase();
    const validExt = ['.jpg', '.jpeg', '.png', '.webp'].some((ext) => lower.endsWith(ext));
    if (!validExt) {
      setProfileError('Foto profil harus berformat JPG, PNG, atau WEBP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setProfileError('Ukuran foto profil maksimal 2 MB.');
      return;
    }

    setAvatarFile(file);
    setRemoveAvatar(false);
    const objectUrl = URL.createObjectURL(file);
    setAvatarPreview(objectUrl);
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    if (name.trim().length < 2) {
      setProfileError('Nama lengkap minimal 2 karakter.');
      return;
    }

    setProfileSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      if (removeAvatar) {
        formData.append('remove_avatar', 'true');
      } else if (avatarFile) {
        formData.append('avatar', avatarFile);
      }

      const res = await fetch('/api/profile', {
        method: 'PATCH',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memperbarui profil.');
      }

      setUser(data.user);
      setName(data.user.name);
      setAvatarPreview(data.user.avatar_url || null);
      setAvatarFile(null);
      setRemoveAvatar(false);
      setProfileSuccess(data.message || 'Profil berhasil diperbarui.');
      // Trigger Navbar refresh via soft page reload event or router refresh
      window.dispatchEvent(new Event('asma-profile-updated'));
    } catch (err: any) {
      setProfileError(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setProfileSaving(false);
    }
  };

  const validation = useMemo(() => validatePasswordRules(newPassword), [newPassword]);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const criteria = [
    { label: 'Minimal 8 karakter', valid: validation.hasMinLength },
    { label: 'Ada huruf besar (A-Z)', valid: validation.hasUppercase },
    { label: 'Ada huruf kecil (a-z)', valid: validation.hasLowercase },
    { label: 'Ada angka (0-9)', valid: validation.hasNumber },
    { label: 'Ada simbol khusus (!@#$%^&*)', valid: validation.hasSymbol },
    { label: 'Tanpa spasi', valid: validation.hasNoSpaces },
  ];

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError(null);
    setPwdSuccess(null);

    if (!user?.must_change_pwd && !currentPassword) {
      setPwdError('Password saat ini wajib diisi untuk verifikasi.');
      return;
    }

    if (!validation.isValid) {
      setPwdError(validation.error || 'Password baru belum memenuhi seluruh syarat keamanan.');
      return;
    }

    if (!passwordsMatch) {
      setPwdError('Konfirmasi password baru tidak cocok.');
      return;
    }

    setPwdSaving(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memperbarui password.');
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setUser((prev: any) => (prev ? { ...prev, must_change_pwd: false } : prev));
      setPwdSuccess('Password berhasil diperbarui.');
    } catch (err: any) {
      setPwdError(err.message || 'Terjadi kesalahan saat mengubah password.');
    } finally {
      setPwdSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="w-6 h-6 border-2 border-[#004A6B] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        <p className="text-xs font-mono text-zinc-500">Memuat pengaturan akun</p>
      </div>
    );
  }

  const roleLabel =
    user?.role === 'MAHASISWA'
      ? 'Mahasiswa'
      : user?.role === 'AKADEMISI'
      ? 'Akademisi / Peninjau'
      : 'Administrator';

  const unitLabel = user?.scope_level
    ? TARGET_LEVEL_LABELS[user.scope_level as TargetLevel]?.full
    : 'Semua ranah (Admin)';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="border border-zinc-200 bg-white rounded-xl p-6">
        <span className="text-xs font-mono text-[#004A6B] block mb-1 font-medium">
          Pengaturan akun mandiri
        </span>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
          Profil & Keamanan Akun
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          Perbarui nama tampilan, foto profil, dan kata sandi akun Anda. Data otoritatif seperti NIM/NIP, role, dan unit dikelola oleh Admin.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Edit Profil + Read-Only Authoritative Metadata */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white rounded-xl p-6 border border-zinc-200 space-y-5">
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
              <User size={16} strokeWidth={1.5} className="text-[#004A6B]" />
              <h2 className="text-sm font-semibold text-zinc-950">Informasi Profil</h2>
            </div>

            {profileError && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs flex items-center gap-2">
                <AlertCircle size={15} strokeWidth={1.5} className="shrink-0 text-red-600" />
                <span>{profileError}</span>
              </div>
            )}

            {profileSuccess && (
              <div role="status" className="p-3 rounded-lg bg-[#F0F7FA] border border-[#BFD8E3] text-[#004A6B] text-xs flex items-center gap-2">
                <CheckCircle2 size={15} strokeWidth={1.5} className="shrink-0" />
                <span>{profileSuccess}</span>
              </div>
            )}

            <form onSubmit={handleProfileSubmit} className="space-y-4 text-xs">
              {/* Avatar Preview & Upload */}
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-[#004A6B] text-white flex items-center justify-center font-semibold text-xl overflow-hidden border border-[#BFD8E3] shrink-0">
                  {avatarPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarPreview}
                      alt={user?.name || 'Foto profil'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{name.charAt(0).toUpperCase() || 'U'}</span>
                  )}
                </div>
                <div className="space-y-2">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    onChange={handleAvatarSelect}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 bg-white hover:bg-[#F0F7FA] hover:border-[#004A6B] text-zinc-800 font-medium transition-colors"
                    >
                      <UploadCloud size={14} strokeWidth={1.5} />
                      <span>Ganti foto</span>
                    </button>
                    {avatarPreview && (
                      <button
                        type="button"
                        onClick={() => {
                          setAvatarFile(null);
                          setAvatarPreview(null);
                          setRemoveAvatar(true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 font-medium transition-colors"
                      >
                        <Trash2 size={13} strokeWidth={1.5} />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                  <p className="text-zinc-500">JPG, PNG, atau WEBP · Maksimal 2 MB</p>
                </div>
              </div>

              <div>
                <label htmlFor="profile-name" className="block font-semibold text-zinc-900 mb-1.5">
                  Nama lengkap
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 font-medium text-zinc-900 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 transition-colors"
                />
              </div>

              {/* Read-Only Authoritative Fields */}
              <div className="pt-2 border-t border-zinc-100 space-y-3">
                <div className="flex items-center gap-1.5 text-zinc-500">
                  <ShieldCheck size={14} strokeWidth={1.5} className="text-[#004A6B]" />
                  <span className="font-mono">Data otoritatif (hanya dapat diubah Admin)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-500 mb-1">NIM / NIP</label>
                    <input
                      type="text"
                      readOnly
                      value={user?.nim_nip || '-'}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-zinc-50 font-mono text-zinc-600 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-500 mb-1">Role akun</label>
                    <input
                      type="text"
                      readOnly
                      value={roleLabel}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-600 cursor-not-allowed"
                    />
                  </div>
                </div>

                {user?.role === 'AKADEMISI' && (
                  <div>
                    <label className="block text-zinc-500 mb-1">Unit / ranah kewenangan</label>
                    <input
                      type="text"
                      readOnly
                      value={unitLabel}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-600 cursor-not-allowed"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-zinc-500 mb-1">Email terdaftar</label>
                  <input
                    type="text"
                    readOnly
                    value={user?.email || 'Belum didaftarkan oleh Admin'}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-zinc-50 font-mono text-zinc-600 cursor-not-allowed"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={profileSaving}
                className="w-full py-2.5 px-4 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {profileSaving ? 'Menyimpan profil' : 'Simpan Perubahan Profil'}
              </button>
            </form>
          </div>
        </div>

        {/* Right: Change Password with Current Password Verification */}
        <div className="lg:col-span-6">
          <div className="bg-white rounded-xl p-6 border border-zinc-200 space-y-5">
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
              <Lock size={16} strokeWidth={1.5} className="text-[#004A6B]" />
              <h2 className="text-sm font-semibold text-zinc-950">Ubah Password</h2>
            </div>

            {pwdError && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs flex items-center gap-2">
                <AlertCircle size={15} strokeWidth={1.5} className="shrink-0 text-red-600" />
                <span>{pwdError}</span>
              </div>
            )}

            {pwdSuccess && (
              <div role="status" className="p-3 rounded-lg bg-[#F0F7FA] border border-[#BFD8E3] text-[#004A6B] text-xs flex items-center gap-2">
                <CheckCircle2 size={15} strokeWidth={1.5} className="shrink-0" />
                <span>{pwdSuccess}</span>
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="space-y-4 text-xs">
              {!user?.must_change_pwd && (
                <div>
                  <label htmlFor="pwd-current" className="block font-semibold text-zinc-900 mb-1.5">
                    Password saat ini
                  </label>
                  <div className="relative">
                    <input
                      id="pwd-current"
                      type={showPasswords ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Masukkan password saat ini"
                      required
                      className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords(!showPasswords)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-700"
                    >
                      {showPasswords ? <EyeOff size={15} strokeWidth={1.5} /> : <Eye size={15} strokeWidth={1.5} />}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="pwd-new" className="block font-semibold text-zinc-900 mb-1.5">
                  Password baru
                </label>
                <input
                  id="pwd-new"
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Masukkan password baru"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30"
                />
              </div>

              <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-xl space-y-1.5">
                <span className="font-mono text-zinc-800 font-semibold block mb-1">
                  Syarat keamanan password
                </span>
                <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                  {criteria.map((c) => (
                    <div key={c.label} className="flex items-center gap-1.5">
                      {c.valid ? (
                        <div className="w-3.5 h-3.5 rounded-full bg-[#BFD8E3]/60 text-[#004A6B] flex items-center justify-center shrink-0">
                          <Check size={10} strokeWidth={1.5} />
                        </div>
                      ) : (
                        <div className="w-3.5 h-3.5 rounded-full bg-zinc-200 text-zinc-500 flex items-center justify-center shrink-0">
                          <span className="w-1 h-1 rounded-full bg-zinc-500" />
                        </div>
                      )}
                      <span className={c.valid ? 'text-[#004A6B] font-semibold' : 'text-zinc-700 font-medium'}>
                        {c.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="pwd-confirm" className="block font-semibold text-zinc-900 mb-1.5">
                  Konfirmasi password baru
                </label>
                <input
                  id="pwd-confirm"
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ketik ulang password baru"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#004A6B] focus:ring-1 focus:ring-[#004A6B]/30"
                />
                {confirmPassword.length > 0 && (
                  <p className={`mt-1 flex items-center gap-1 ${passwordsMatch ? 'text-emerald-700 font-medium' : 'text-red-600'}`}>
                    {passwordsMatch ? (
                      <>
                        <Check size={12} strokeWidth={1.5} className="text-emerald-700" />
                        <span>Konfirmasi password sesuai</span>
                      </>
                    ) : (
                      <>
                        <X size={12} strokeWidth={1.5} className="text-red-500" />
                        <span>Konfirmasi password belum cocok</span>
                      </>
                    )}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={pwdSaving || !validation.isValid || !passwordsMatch}
                className="w-full py-2.5 px-4 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {pwdSaving ? 'Memperbarui password' : 'Perbarui Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
