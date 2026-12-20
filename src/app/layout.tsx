import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import NextTopLoader from 'nextjs-toploader';
import './globals.css';
import { Navbar } from '@/components/Navbar';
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

export const metadata: Metadata = {
  metadataBase: new URL('https://aspirasimahasiswafstuinjakarta.vercel.app'),
  alternates: {
    canonical: '/',
  },
  title: {
    default: 'ASMA — Sistem Aspirasi Mahasiswa Resmi FST UIN Jakarta',
    template: '%s | ASMA FST UIN Jakarta',
  },
  description:
    'Wadah resmi penyampaian aspirasi, kritik, dan saran mahasiswa FST UIN Jakarta secara aman, anonim, dan transparan ke Jurusan, Fakultas, dan Universitas.',
  keywords: [
    'ASMA',
    'UIN Jakarta',
    'FST UIN Jakarta',
    'Aspirasi Mahasiswa',
    'Syarif Hidayatullah',
    'Pengaduan Kampus',
    'Sistem Aspirasi',
  ],
  authors: [{ name: 'FST UIN Syarif Hidayatullah Jakarta' }],
  creator: 'Pusat Sistem ASMA FST UIN Jakarta',
  publisher: 'UIN Syarif Hidayatullah Jakarta',
  openGraph: {
    title: 'ASMA — Sistem Aspirasi Mahasiswa Resmi FST UIN Jakarta',
    description:
      'Wadah resmi penyampaian aspirasi, kritik, dan saran mahasiswa FST UIN Jakarta secara aman, anonim, dan transparan ke Jurusan, Fakultas, dan Universitas.',
    url: 'https://aspirasimahasiswafstuinjakarta.vercel.app',
    siteName: 'ASMA FST UIN Jakarta',
    locale: 'id_ID',
    type: 'website',
    images: [
      {
        url: 'https://aspirasimahasiswafstuinjakarta.vercel.app/og-banner.png',
        secureUrl: 'https://aspirasimahasiswafstuinjakarta.vercel.app/og-banner.png',
        width: 1200,
        height: 630,
        alt: 'ASMA — Sistem Aspirasi Mahasiswa FST UIN Syarif Hidayatullah Jakarta',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ASMA — Sistem Aspirasi Mahasiswa Resmi FST UIN Jakarta',
    description:
      'Wadah resmi penyampaian aspirasi, kritik, dan saran mahasiswa FST UIN Jakarta secara aman, anonim, dan transparan ke Jurusan, Fakultas, dan Universitas.',
    images: ['https://aspirasimahasiswafstuinjakarta.vercel.app/og-banner.png'],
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
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" data-scroll-behavior="smooth" className={`${inter.variable} ${jetbrainsMono.variable} scroll-smooth`}>
      <head>
        <link rel="image_src" href="https://aspirasimahasiswafstuinjakarta.vercel.app/og-banner.png" />
      </head>
      <body className="min-h-screen bg-[#F8FAFC] text-[#141414] font-sans antialiased flex flex-col selection:bg-[#004A6B] selection:text-white">
        <NextTopLoader
          color="#004A6B"
          height={2}
          showSpinner={false}
          shadow="none"
          speed={300}
          crawlSpeed={200}
          zIndex={1600}
        />
        <SessionTimeoutManager />
        <Navbar />
        <main className="flex-1">{children}</main>
        <CookieConsentBanner />
      </body>
    </html>
  );
}
