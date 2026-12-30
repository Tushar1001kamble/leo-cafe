import type { MetadataRoute } from 'next';
import { getSite, siteUrl } from '@/lib/site';

export const revalidate = 300;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [url, { demo }] = await Promise.all([siteUrl(), getSite()]);
  return ['', '/menu', '/offer', '/about', '/contact', '/privacy', ...(demo ? ['/how-it-works'] : [])].map(p => ({ url: url + p }));
}
