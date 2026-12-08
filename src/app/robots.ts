import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/dashboard/', '/ajukan/'],
    },
    sitemap: 'https://aspirasimahasiswafstuinjakarta.vercel.app/sitemap.xml',
  };
}
