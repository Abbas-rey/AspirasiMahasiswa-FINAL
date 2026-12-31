'use client';

import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  LogOut,
  Clock,
  Smartphone,
} from 'lucide-react';
import { FirstLoginPasswordModal } from '@/components/FirstLoginPasswordModal';
import { fetchAuthMe, invalidateAuthMeCache } from '@/lib/client-auth';

interface StagingAccount {
  nim_nip: string;
  name: string;
  role: 'MAHASISWA' | 'AKADEMISI' | 'ADMIN';
  scope_level: string | null;
}

const DEFAULT_STAGING_ACCOUNTS: StagingAccount[] = [
  { nim_nip: '1251420001', name: 'Fathia Rahma', role: 'MAHASISWA', scope_level: null },
  { nim_nip: '1251420044', name: 'Achmad Suva', role: 'MAHASISWA', scope_level: null },
  { nim_nip: '1251420099', name: 'Dimas Pratama', role: 'MAHASISWA', scope_level: null },
  { nim_nip: '198503152010121002', name: 'Dr. Husni Teja Sukmana, S.T., M.Sc., Ph.D.', role: 'AKADEMISI', scope_level: 'JURUSAN' },
  { nim_nip: '197608222005011003', name: 'Prof. Dr. Frans Sudirjo, M.Kom.', role: 'AKADEMISI', scope_level: 'FAKULTAS' },
  { nim_nip: '197001011995031001', name: 'Drs. H. Mamat Salam, M.Si.', role: 'AKADEMISI', scope_level: 'UNIVERSITAS' },
  { nim_nip: 'admin', name: 'Administrator Pusat Sistem ASMA', role: 'ADMIN', scope_level: null },
];

const STAGING_ACCOUNTS_TTL_MS = 30_000;
const MAX_DROPDOWN_ACCOUNTS = 30;
let cachedStagingAccounts: StagingAccount[] | null = null;
let cachedStagingAccountsAt = 0;

function getStagingDefaultPassword(nimNip: string): string {
  return nimNip === 'admin' ? 'admin123' : `Uin${nimNip}`;
}

function formatRoleLabel(account: StagingAccount): string {
  if (account.role === 'ADMIN') return 'Admin';
  if (account.role === 'MAHASISWA') return 'Mahasiswa';
  if (account.scope_level === 'JURUSAN') return 'Akademisi · Jurusan';
  if (account.scope_level === 'FAKULTAS') return 'Akademisi · Fakultas';
  if (account.scope_level === 'UNIVERSITAS') return 'Akademisi · Universitas';
  return 'Akademisi';
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '';
  const reason = searchParams.get('reason') || '';

  const [nimNip, setNimNip] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Active session state (if user already logged in)
  const [activeSession, setActiveSession] = useState<any | null>(null);

  // First Login Modal State
  const [showFirstLoginModal, setShowFirstLoginModal] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState<any | null>(null);
  const [tempToken, setTempToken] = useState<string | null>(null);

  // Forgot password helper modal
  const [showForgotModal, setShowForgotModal] = useState(false);

  // Staging account picker dropdown (opens when focusing/clicking NIM input)
  const [stagingAccounts, setStagingAccounts] = useState<StagingAccount[]>(DEFAULT_STAGING_ACCOUNTS);
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const accountPickerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (cachedStagingAccounts && Date.now() - cachedStagingAccountsAt < STAGING_ACCOUNTS_TTL_MS) {
      setStagingAccounts(cachedStagingAccounts);
      return;
    }
    let active = true;
    fetch('/api/staging/accounts')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.accounts) && data.accounts.length > 0) {
          cachedStagingAccounts = data.accounts;
          cachedStagingAccountsAt = Date.now();
          setStagingAccounts(data.accounts);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (accountPickerRef.current && !accountPickerRef.current.contains(event.target as Node)) {
        setShowAccountDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredAccounts = useMemo(() => {
    const query = nimNip.trim().toLowerCase();
    const exactSelected = stagingAccounts.some((acc) => acc.nim_nip.toLowerCase() === query);
    if (!query || exactSelected) return stagingAccounts;
    return stagingAccounts.filter(
      (acc) =>
        acc.nim_nip.toLowerCase().includes(query) ||
        acc.name.toLowerCase().includes(query) ||
        formatRoleLabel(acc).toLowerCase().includes(query)
    );
  }, [nimNip, stagingAccounts]);

  const visibleAccounts = useMemo(
    () => filteredAccounts.slice(0, MAX_DROPDOWN_ACCOUNTS),
    [filteredAccounts]
  );

  const handleSelectStagingAccount = (account: StagingAccount) => {
    setNimNip(account.nim_nip);
    setPassword(getStagingDefaultPassword(account.nim_nip));
    setError(null);
    setShowAccountDropdown(false);
  };

  useEffect(() => {
    let active = true;
    fetchAuthMe().then((result) => {
      if (active && result.ok && result.user) {
        setActiveSession(result.user);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleLogoutCurrent = async () => {
    try {
      invalidateAuthMeCache();
      await fetch('/api/auth/logout', { method: 'POST' });
      setActiveSession(null);
      window.dispatchEvent(new Event('asma:auth-changed'));
      router.refresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nim_nip: nimNip,
          password,
          remember_me: rememberMe,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login gagal');
      }

      const user = data.user;
      setLoggedInUser(user);

      // If user must change password, open modal and store temporary token without creating a permanent session
      if (data.require_change_pwd) {
        setTempToken(data.temp_token);
        setShowFirstLoginModal(true);
        setLoading(false);
        return;
      }

      // Otherwise redirect to appropriate dashboard
      proceedToDashboard(user.role);
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan sistem saat login.');
      setLoading(false);
    }
  };

  const proceedToDashboard = (role: string) => {
    try {
      localStorage.setItem('asma_last_activity', Date.now().toString());
    } catch {}
    invalidateAuthMeCache();
    window.dispatchEvent(new Event('asma:auth-changed'));

    if (callbackUrl) {
      router.push(callbackUrl);
      return;
    }
    switch (role) {
      case 'MAHASISWA':
        router.push('/dashboard/mahasiswa');
        break;
      case 'AKADEMISI':
        router.push('/dashboard/akademisi');
        break;
      case 'ADMIN':
        router.push('/dashboard/admin');
        break;
      default:
        router.push('/');
    }
    router.refresh();
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-paper">
      {/* First Login Modal */}
      {showFirstLoginModal && loggedInUser && (
        <FirstLoginPasswordModal
          isOpen={showFirstLoginModal}
          userName={loggedInUser.name}
          tempToken={tempToken || undefined}
          onSuccess={() => {
            setShowFirstLoginModal(false);
            proceedToDashboard(loggedInUser.role);
          }}
          onSkip={() => {
            setShowFirstLoginModal(false);
            proceedToDashboard(loggedInUser.role);
          }}
        />
      )}

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/45">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-card-hover border border-zinc-200">
            <h4 className="text-base font-semibold text-zinc-950 mb-2">Bantuan lupa password</h4>
            <p className="text-xs text-zinc-600 leading-relaxed mb-4">
              Password default sistem adalah <code className="font-mono text-zinc-900">Uin</code> diikuti nomor NIM/NIP Anda (contoh: <code className="font-mono text-zinc-900">Uin1251420044</code>).
              <br /><br />
              Jika Anda sudah pernah mengganti password dan lupa, silakan hubungi <strong className="font-semibold text-zinc-900">Administrator Sistem ASMA</strong> atau <strong className="font-semibold text-zinc-900">Bagian Akademik Fakultas</strong> untuk permohonan reset password ke default.
            </p>
            <button
              onClick={() => setShowForgotModal(false)}
              className="w-full py-2.5 rounded-lg bg-[#004A6B] text-white text-xs font-semibold hover:bg-[#00364E] transition-colors"
            >
              Saya mengerti
            </button>
          </div>
        </div>
      )}

      {/* Main Split Screen Container */}
      <div className="max-w-4xl w-full bg-white rounded-2xl shadow-card border border-zinc-200 overflow-visible grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        {/* Left Side: Login Form (7 cols on lg) */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
          <div>
            {/* Header */}
            <div className="mb-6">
              <Link href="/" className="inline-flex items-center gap-2.5 mb-4 group">
                <div className="w-9 h-9 rounded-lg bg-white border border-[#BFD8E3] flex items-center justify-center overflow-hidden p-1">
                  <Image
                    src="/logo.png"
                    alt="Logo ASMA"
                    width={32}
                    height={32}
                    priority
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="font-semibold text-zinc-900 text-sm group-hover:text-[#004A6B] transition-colors">ASMA UIN Jakarta</span>
              </Link>
              <h1 className="text-2xl font-semibold text-zinc-950 tracking-tight">
                Masuk ke Akun Anda
              </h1>
              <p className="text-xs text-zinc-600 mt-1 font-normal">
                Gunakan NIM bagi Mahasiswa atau NIP bagi Dosen / Tenaga Kependidikan
              </p>
            </div>

            {/* Active Session Notice Banner (if user already logged in) */}
            {activeSession && (
              <div className="mb-5 p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <span className="text-zinc-500">Sesi aktif: </span>
                  <strong className="text-zinc-900 font-semibold">{activeSession.name}</strong>{' '}
                  <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-[#F0F7FA] text-[#004A6B] border border-[#BFD8E3]">
                    {activeSession.role === 'MAHASISWA' ? 'Mahasiswa' : activeSession.role === 'AKADEMISI' ? 'Akademisi' : 'Admin'}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={
                      activeSession.role === 'MAHASISWA'
                        ? '/dashboard/mahasiswa'
                        : activeSession.role === 'AKADEMISI'
                        ? '/dashboard/akademisi'
                        : '/dashboard/admin'
                    }
                    className="px-3 py-1.5 bg-[#004A6B] text-white rounded-lg font-semibold hover:bg-[#00364E] transition-colors text-xs"
                  >
                    Buka Dasbor
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogoutCurrent}
                    className="px-3 py-1.5 bg-white border border-zinc-300 text-zinc-900 rounded-lg font-medium hover:bg-zinc-100 transition-colors flex items-center gap-1 text-xs"
                  >
                    <LogOut size={12} strokeWidth={1.5} />
                    <span>Keluar</span>
                  </button>
                </div>
              </div>
            )}

            {/* Inactivity Timeout Notice Banner */}
            {reason === 'inactivity' && !error && (
              <div className="mb-5 p-3.5 rounded-xl bg-zinc-50 border border-zinc-300 text-zinc-800 text-xs flex items-start gap-2.5">
                <Clock size={16} strokeWidth={1.5} className="text-zinc-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-zinc-900">Sesi berakhir karena tidak ada aktivitas</p>
                  <p className="text-zinc-600 mt-0.5 leading-relaxed">
                    Anda otomatis dikeluarkan dari sistem karena tidak melakukan aktivitas selama 1 jam demi menjaga keamanan akun. Silakan masuk kembali.
                  </p>
                </div>
              </div>
            )}

            {/* Device Limit Exceeded Notice Banner */}
            {reason === 'device_limit' && !error && (
              <div className="mb-5 p-3.5 rounded-xl bg-zinc-50 border border-zinc-300 text-zinc-900 text-xs flex items-start gap-2.5">
                <Smartphone size={16} strokeWidth={1.5} className="text-zinc-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-zinc-950">Sesi dihentikan: batas maksimal 2 perangkat</p>
                  <p className="text-zinc-700 mt-0.5 leading-relaxed">
                    Akun Anda baru saja masuk dari perangkat baru. Sesuai kebijakan sistem ASMA, 1 akun maksimal hanya dapat aktif di 2 perangkat sekaligus, sehingga sesi di perangkat terlama ini otomatis dinonaktifkan.
                  </p>
                </div>
              </div>
            )}

            {/* Error banner */}
            {error && (
              <div role="alert" className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-center gap-2.5">
                <AlertCircle size={16} strokeWidth={1.5} className="shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-4">
              <div ref={accountPickerRef}>
                <label htmlFor="login-nim" className="block text-xs font-semibold text-zinc-900 mb-1.5">
                  NIM / NIP / Username
                </label>
                <div className="relative">
                  <User size={16} strokeWidth={1.5} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input
                    id="login-nim"
                    type="text"
                    value={nimNip}
                    onChange={(e) => {
                      setNimNip(e.target.value);
                      setShowAccountDropdown(true);
                    }}
                    onFocus={() => setShowAccountDropdown(true)}
                    onClick={() => setShowAccountDropdown(true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setShowAccountDropdown(false);
                    }}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    placeholder="Contoh: 1251420044 atau NIP"
                    required
                    aria-expanded={showAccountDropdown}
                    aria-controls="staging-account-listbox"
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#004A6B]/20 focus:border-[#004A6B] transition-colors"
                  />
                  {showAccountDropdown && filteredAccounts.length > 0 && (
                    <div
                      id="staging-account-listbox"
                      role="listbox"
                      aria-label="Daftar akun Staging"
                      className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-white border border-zinc-200 rounded-xl shadow-lg max-h-72 overflow-y-auto divide-y divide-zinc-100"
                    >
                      {visibleAccounts.map((account) => {
                        const isSelected = nimNip === account.nim_nip;
                        return (
                          <button
                            key={account.nim_nip}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectStagingAccount(account);
                            }}
                            className={`w-full text-left px-3.5 py-2.5 hover:bg-[#F0F7FA] transition-colors flex items-center justify-between gap-3 ${
                              isSelected ? 'bg-[#F0F7FA]' : ''
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-zinc-900 truncate">
                                {account.name}
                              </p>
                              <p className="text-[11px] font-mono text-zinc-500 truncate mt-0.5">
                                {account.nim_nip}
                              </p>
                            </div>
                            <span className="shrink-0 text-[10px] font-medium px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200">
                              {formatRoleLabel(account)}
                            </span>
                          </button>
                        );
                      })}
                      {filteredAccounts.length > MAX_DROPDOWN_ACCOUNTS && (
                        <div className="px-3.5 py-2 text-[11px] text-zinc-500 bg-zinc-50 text-center">
                          Menampilkan {MAX_DROPDOWN_ACCOUNTS} dari {filteredAccounts.length} akun — ketik NIM/nama untuk menyaring
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="block text-xs font-semibold text-zinc-900">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-xs text-[#004A6B] hover:text-[#00364E] hover:underline font-medium"
                  >
                    Lupa password?
                  </button>
                </div>
                <div className="relative">
                  <Lock size={16} strokeWidth={1.5} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    required
                    className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#004A6B]/20 focus:border-[#004A6B] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-700"
                  >
                    {showPassword ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label htmlFor="login-remember" className="flex items-center gap-2 cursor-pointer">
                  <input
                    id="login-remember"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-zinc-300 accent-[#004A6B] focus:ring-[#004A6B]"
                  />
                  <span className="text-xs font-medium text-zinc-800">Ingat Saya</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-2.5 px-4 rounded-lg bg-[#004A6B] hover:bg-[#00364E] text-white text-sm font-semibold transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Memverifikasi Kredensial</span>
                  </>
                ) : (
                  <>
                    <span>Login</span>
                    <ArrowRight size={16} strokeWidth={1.5} />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Right Side: Official Civic Azure Panel */}
        <div className="hidden lg:flex lg:col-span-5 bg-[#004A6B] border-l border-[#00364E] lg:rounded-r-2xl p-10 flex-col justify-between text-white">
          {/* Top label */}
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#8CB9CC]" />
            <span className="text-xs font-mono font-medium text-[#BFD8E3]">
              Sistem keamanan terpadu
            </span>
          </div>

          {/* Center Text */}
          <div className="space-y-3 my-auto">
            <h3 className="text-2xl font-semibold leading-snug tracking-tight">
              Ruang aman menyuarakan perubahan
            </h3>
            <p className="text-xs text-[#BFD8E3] leading-relaxed">
              Setiap kritik dan keluhan dilindungi oleh sesi terenkripsi serta penegakan privasi ketat untuk menjaga kebebasan berpendapat mahasiswa.
            </p>
          </div>

          {/* Bottom Info Box */}
          <div className="p-4 rounded-xl bg-[#00364E] border border-white/15 text-xs text-[#BFD8E3] space-y-1.5">
            <p className="font-semibold text-white">Jaminan perlindungan akun</p>
            <p className="leading-relaxed">
              Mode anonim menyensor nama, NIM, dan email Anda sepenuhnya dari tampilan peninjau maupun publik.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-xs text-zinc-400">Memuat formulir login</div>}>
      <LoginForm />
    </Suspense>
  );
}
