'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { CheckCircle2, AlertCircle, Eye, EyeOff, Check, X } from 'lucide-react';
import { validatePasswordRules } from '@/lib/utils';

interface FirstLoginPasswordModalProps {
  isOpen: boolean;
  onSuccess: () => void;
  onSkip?: () => void;
  userName?: string;
  tempToken?: string;
}

export function FirstLoginPasswordModal({
  isOpen,
  onSuccess,
  onSkip,
  userName = 'Pengguna',
  tempToken,
}: FirstLoginPasswordModalProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validation = useMemo(() => {
    return validatePasswordRules(newPassword);
  }, [newPassword]);

  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validation.isValid) {
      setError(validation.error || 'Password belum memenuhi seluruh syarat keamanan.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          new_password: newPassword,
          ...(tempToken && { temp_token: tempToken }),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengubah password.');
      }

      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = async () => {
    if (tempToken) {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/auth/skip-first-change', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ temp_token: tempToken }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Gagal memproses sesi login.');
        }

        if (onSkip) onSkip();
      } catch (err: any) {
        setError(err.message || 'Terjadi kesalahan sistem.');
      } finally {
        setLoading(false);
      }
    } else {
      if (onSkip) onSkip();
    }
  };

  const criteria = [
    { label: 'Minimal 8 karakter', valid: validation.hasMinLength },
    { label: 'Ada huruf besar (A-Z)', valid: validation.hasUppercase },
    { label: 'Ada huruf kecil (a-z)', valid: validation.hasLowercase },
    { label: 'Ada angka (0-9)', valid: validation.hasNumber },
    { label: 'Ada simbol khusus (!@#$%^&*)', valid: validation.hasSymbol },
    { label: 'Tanpa spasi', valid: validation.hasNoSpaces },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/45">
      <div role="dialog" aria-modal="true" aria-labelledby="flm-title" className="bg-white rounded-xl max-w-md w-full p-6 shadow-card-hover border border-zinc-200 relative">
        <div className="w-11 h-11 rounded-lg bg-white border border-[#BFD8E3] flex items-center justify-center p-1.5 mx-auto mb-3 overflow-hidden">
          <Image
            src="/logo.png"
            alt="Logo ASMA"
            width={36}
            height={36}
            priority
            className="w-full h-full object-contain"
          />
        </div>

        <div className="text-center mb-5">
          <h3 id="flm-title" className="text-lg font-semibold text-zinc-950 tracking-tight">
            Perbarui Password Akun
          </h3>
          <p className="text-xs text-zinc-700 mt-1 leading-relaxed font-normal">
            Akun <span className="font-semibold text-zinc-950">{userName}</span> masih menggunakan password bawaan sistem. Disarankan memperbarui kata sandi demi keamanan akun Anda.
          </p>
        </div>

        {error && (
          <div role="alert" className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs flex items-center gap-2">
            <AlertCircle size={15} strokeWidth={1.5} className="shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="flm-new-password" className="block text-xs font-semibold text-zinc-900 mb-1.5">
              Password Baru
            </label>
            <div className="relative">
              <input
                id="flm-new-password"
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Password baru"
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#004A6B]/20 focus:border-[#004A6B] transition-colors pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-700"
              >
                {showPassword ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
              </button>
            </div>
          </div>

          {/* Real-time Checklist Criteria */}
          <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-xl space-y-1.5">
            <span className="text-xs font-mono text-zinc-800 font-semibold block mb-1">
              Syarat keamanan password
            </span>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1">
              {criteria.map((c) => (
                <div key={c.label} className="flex items-center gap-1.5 text-xs">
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
            <label htmlFor="flm-confirm-password" className="block text-xs font-semibold text-zinc-900 mb-1.5">
              Konfirmasi Password Baru
            </label>
            <input
              id="flm-confirm-password"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ketik ulang password baru"
              required
              className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#004A6B]/20 focus:border-[#004A6B] transition-colors"
            />
            {confirmPassword.length > 0 && (
              <p className={`text-xs mt-1 flex items-center gap-1 ${passwordsMatch ? 'text-emerald-700 font-medium' : 'text-red-600'}`}>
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

          {/* Action Buttons: Simpan & Nanti */}
          <div className="pt-2 flex flex-col sm:flex-row items-center gap-2">
              <button
              type="submit"
              disabled={loading || !validation.isValid || !passwordsMatch}
              className="w-full sm:flex-1 py-2.5 px-4 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white text-xs font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Menyimpan</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={14} strokeWidth={1.5} />
                  <span>Simpan Password</span>
                </>
              )}
            </button>

            {onSkip && (
              <button
                type="button"
                onClick={handleSkip}
                disabled={loading}
                className="w-full sm:w-auto py-2.5 px-4 rounded-lg border border-zinc-300 hover:bg-zinc-100 text-zinc-700 hover:text-zinc-900 text-xs font-medium transition-colors cursor-pointer"
              >
                Nanti
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
