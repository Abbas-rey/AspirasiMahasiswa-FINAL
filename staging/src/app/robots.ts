import type { MetadataRoute } from 'next';

/**
 * Staging environment blocks all search engine crawlers
 * so UAT / dummy data is never indexed publicly.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      disallow: '/',
    },
  };
}
