import type { MetadataRoute } from 'next';

/**
 * Staging environment returns an empty sitemap so UAT/dummy URLs
 * and Production domain references are never exposed to crawlers.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [];
}
