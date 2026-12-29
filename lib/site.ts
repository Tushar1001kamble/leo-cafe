import 'server-only';
import { cache } from 'react';
import { env } from './env';
import { publicDb, serviceDb } from './supabase';

export type Hours = { open: string; close: string; closed: boolean }[]; // Sunday first
export type Photos = { hero?: string; story?: string; gallery?: string[] };

/** Uploaded photos live in Supabase. A path starting with / is a photo that ships with the site, in public/photos. */
export const photoUrl = (path: string) => path.startsWith('/') ? path : `${env.supabaseUrl}/storage/v1/object/public/photos/${path}`;

/** Public address for the QR code and links: the one saved in Settings, or else SITE_URL. */
export async function siteUrl() {
  const { data, error } = await serviceDb().from('settings').select('site_url').single();
  if (error) throw new Error(`Could not load the website address: ${error.message}`);
  return data.site_url || env.siteUrl;
}

/** Settings that are fine to show to anyone. Never add private fields here. */
export const getSite = cache(async () => {
  const { data, error } = await serviceDb().from('settings')
    .select('discount_percent, coupon_days, min_order, address, phone, whatsapp, email, instagram, facebook, story, hours, photos, demo_since, test_mode').single();
  if (error) throw new Error(`Could not load settings: ${error.message}`);
  const { demo_since, test_mode, ...rest } = data;
  return { ...rest, demo: !!demo_since, live: !test_mode, hours: data.hours as Hours, photos: data.photos as Photos };
});

export const getMenu = cache(async () => {
  const { data, error } = await publicDb().from('categories')
    .select('id, name, products (id, name, description, price, image_path, is_veg, sold_out, best_seller)')
    .order('sort').order('name', { referencedTable: 'products' });
  if (error) throw new Error(`Could not load the menu: ${error.message}`);
  return data.map(c => ({ ...c, products: c.products.map(({ image_path, ...p }) => ({ ...p, image: image_path && photoUrl(image_path) })) }));
});
export type MenuCategory = Awaited<ReturnType<typeof getMenu>>[number];
export type MenuProduct = MenuCategory['products'][number];
