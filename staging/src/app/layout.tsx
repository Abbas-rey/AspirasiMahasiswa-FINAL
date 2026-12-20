import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import NextTopLoader from 'nextjs-toploader';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { StagingBanner } from '@/components/StagingBanner';
import { SessionTimeoutManager } from '@/components/SessionTimeoutManager';
import { CookieConsentBanner } from '@/components/CookieConsentBanner';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

function parseStagingMetadataBase(rawUrl: string | undefined): URL | undefined {
  if (!rawUrl || !rawUrl.trim()) return undefined;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed : undefined;
  } catch {
    return undefined;
  }
}

const stagingMetadataBase = parseStagingMetadataBase(process.env.NEXT_PUBLIC_APP_URL);

export const metadata: Metadata = {
  ...(stagingMetadataBase ? { metadataBase: stagingMetadataBase } : {}),
  title: {
    default: '[STAGING] ASMA — Lingkungan Pengujian & UAT FST UIN Jakarta',
    template: '[STAGING] %s | ASMA FST UIN Jakarta',
  },
  description:
    'Lingkungan Staging dan User Acceptance Testing (UAT) untuk Sistem Aspirasi Mahasiswa (ASMA) FST UIN Jakarta.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
  icons: {
    icon: [
      { url: '/logo.png', sizes: 'any', type: 'image/png' },
      { url: '/icon.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/logo.png',
    apple: [
      { url: '/logo.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" data-scroll-behavior="smooth" className={`${inter.variable} ${jetbrainsMono.variable} scroll-smooth`}>
      <body className="min-h-screen bg-[#F8FAFC] text-[#141414] font-sans antialiased flex flex-col selection:bg-[#004A6B] selection:text-white">
        <NextTopLoader
          color="#D97706"
          height={2}
          showSpinner={false}
          shadow="none"
          speed={300}
          crawlSpeed={200}
          zIndex={1600}
        />
        <StagingBanner />
        <SessionTimeoutManager />
        <Navbar />
        <main className="flex-1">{children}</main>
        <CookieConsentBanner />
      </body>
    </html>
  );
}
