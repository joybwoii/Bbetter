import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';

export const maxDuration = 15;

export async function POST(request: Request) {
  try {
    const { code, cartTotal } = await request.json();

    if (!code || typeof code !== 'string') {
      return NextResponse.json({ error: 'Coupon code is required' }, { status: 400 });
    }

    if (typeof cartTotal !== 'number' || cartTotal <= 0) {
      return NextResponse.json({ error: 'Invalid cart total' }, { status: 400 });
    }

    const normalizedCode = code.trim().toUpperCase();

    // Lookup coupon by ID (code is stored as the document ID in uppercase)
    const couponRef = adminDb.collection('coupons').doc(normalizedCode);
    const couponDoc = await couponRef.get();

    if (!couponDoc.exists) {
      return NextResponse.json({ error: 'Invalid coupon code' }, { status: 404 });
    }

    const coupon = couponDoc.data()!;

    // Check if coupon is active
    if (coupon.isActive === false) {
      return NextResponse.json({ error: 'This coupon is no longer active' }, { status: 400 });
    }

    // Check expiry
    if (coupon.expiresAt) {
      const expiryDate = new Date(coupon.expiresAt);
      if (expiryDate < new Date()) {
        return NextResponse.json({ error: 'This coupon has expired' }, { status: 400 });
      }
    }

    // Check minimum order amount
    if (coupon.minOrderAmount && cartTotal < coupon.minOrderAmount) {
      return NextResponse.json({
        error: `Minimum order amount of ₹${coupon.minOrderAmount.toLocaleString('en-IN')} required for this coupon`
      }, { status: 400 });
    }

    // Check usage limit
    if (coupon.usageLimit !== undefined && coupon.usageLimit !== null) {
      const usedCount = coupon.usedCount || 0;
      if (usedCount >= coupon.usageLimit) {
        return NextResponse.json({ error: 'This coupon has reached its usage limit' }, { status: 400 });
      }
    }

    // Calculate discount
    let discountAmount = 0;
    if (coupon.type === 'percentage') {
      discountAmount = Math.round((cartTotal * coupon.value) / 100);
      // Apply max discount cap if set
      if (coupon.maxDiscount && discountAmount > coupon.maxDiscount) {
        discountAmount = coupon.maxDiscount;
      }
    } else if (coupon.type === 'fixed') {
      discountAmount = Math.min(coupon.value, cartTotal); // Cannot exceed cart total
    }

    // Ensure discount doesn't make total negative
    discountAmount = Math.min(discountAmount, cartTotal);

    return NextResponse.json({
      success: true,
      code: normalizedCode,
      discountAmount,
      discountType: coupon.type,
      discountValue: coupon.value,
      description: coupon.description || '',
    });
  } catch (error: unknown) {
    console.error('Coupon validation error:', error);
    return NextResponse.json(
      { error: 'Failed to validate coupon' },
      { status: 500 }
    );
  }
}
