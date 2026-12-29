import type { Metadata } from 'next';
import { CouponDesk } from '@/components/coupon-desk';
import { requireMember } from '@/lib/auth';

export const metadata: Metadata = { title: 'Coupons' };
export default async function Coupons() {
  await requireMember('coupons');
  return <div className="max-w-lg"><h1 className="mb-7 text-4xl">Check a coupon</h1><CouponDesk /></div>;
}
