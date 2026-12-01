'use server';

import { adminDb } from '@/lib/firebase/admin';
import { verifyAdmin } from '@/lib/actions/auth';
import { revalidatePath } from 'next/cache';

export interface Coupon {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount?: number;
  maxDiscount?: number;
  usageLimit?: number;
  usedCount?: number;
  expiresAt?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
}

export async function getCoupons(): Promise<Coupon[]> {
  try {
    const snap = await adminDb.collection('coupons').get();
    const coupons = snap.docs.map(doc => ({ id: doc.id, code: doc.id, ...doc.data() } as Coupon));
    coupons.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    return coupons;
  } catch (error) {
    console.error('getCoupons error:', error);
    return [];
  }
}

export async function createCoupon(data: Omit<Coupon, 'id' | 'usedCount' | 'createdAt'>): Promise<{ success?: boolean; error?: string }> {
  try {
    await verifyAdmin();
    const code = data.code.trim().toUpperCase();
    if (!code) return { error: 'Coupon code is required' };
    if (!data.type || !data.value) return { error: 'Type and value are required' };

    const existing = await adminDb.collection('coupons').doc(code).get();
    if (existing.exists) return { error: `Coupon code "${code}" already exists` };

    await adminDb.collection('coupons').doc(code).set({
      ...data,
      code,
      usedCount: 0,
      isActive: data.isActive ?? true,
      createdAt: new Date().toISOString(),
    });
    revalidatePath('/admin/coupons');
    return { success: true };
  } catch (error: unknown) {
    console.error('createCoupon error:', error);
    return { error: error instanceof Error ? error.message : 'Failed to create coupon' };
  }
}

export async function toggleCouponStatus(code: string, currentStatus: boolean): Promise<{ success?: boolean; error?: string }> {
  try {
    await verifyAdmin();
    await adminDb.collection('coupons').doc(code).update({ isActive: !currentStatus });
    revalidatePath('/admin/coupons');
    return { success: true };
  } catch (error: unknown) {
    console.error('toggleCouponStatus error:', error);
    return { error: error instanceof Error ? error.message : 'Failed to toggle coupon' };
  }
}

export async function deleteCoupon(code: string): Promise<{ success?: boolean; error?: string }> {
  try {
    await verifyAdmin();
    await adminDb.collection('coupons').doc(code).delete();
    revalidatePath('/admin/coupons');
    return { success: true };
  } catch (error: unknown) {
    console.error('deleteCoupon error:', error);
    return { error: error instanceof Error ? error.message : 'Failed to delete coupon' };
  }
}
