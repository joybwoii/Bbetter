import { NextResponse } from 'next/server';
import { adminDb, adminAuth } from '@/lib/firebase/admin';
import { sendEmail, generateOrderPlacedEmailHtml } from '@/lib/email';
import { cookies } from 'next/headers';
import { FieldValue } from 'firebase-admin/firestore';

// Allow up to 30 seconds for this route on Vercel
export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const { orderDetails } = await request.json();

    if (!orderDetails || !orderDetails.items || !orderDetails.shipping) {
      return NextResponse.json({ error: 'Missing order details' }, { status: 400 });
    }

    if (!Array.isArray(orderDetails.items) || orderDetails.items.length === 0) {
      return NextResponse.json({ error: 'Order must contain at least one item' }, { status: 400 });
    }

    // Try to get authenticated user email from session cookie (optional — guest checkout allowed)
    let sessionUserEmail: string | null = null;
    let sessionUserId: string | null = null;
    try {
      const cookieStore = await cookies();
      const session = cookieStore.get('__session')?.value;
      if (session) {
        const decoded = await adminAuth.verifySessionCookie(session, false);
        sessionUserEmail = decoded.email || null;
        sessionUserId = decoded.uid || null;
      }
    } catch {
      // Guest checkout — no session required, that's fine
    }

    // Aggregate quantities per productId to prevent duplicate items bypassing stock checks
    const aggregatedItemsMap = new Map<string, { id: string; name: string; quantity: number }>();
    for (const rawItem of orderDetails.items) {
      if (!rawItem?.id) continue;
      const qty = Math.max(1, parseInt(String(rawItem.quantity)) || 1);
      const existing = aggregatedItemsMap.get(rawItem.id);
      if (existing) {
        existing.quantity += qty;
      } else {
        aggregatedItemsMap.set(rawItem.id, { id: rawItem.id, name: String(rawItem.name || 'Item'), quantity: qty });
      }
    }

    const aggregatedItems = Array.from(aggregatedItemsMap.values());
    if (aggregatedItems.length === 0) {
      return NextResponse.json({ error: 'Order must contain at least one valid item' }, { status: 400 });
    }

    // Server-side price & stock validation — fetch real data from DB
    const productDocs = await Promise.all(
      aggregatedItems.map(item => adminDb.collection('products').doc(item.id).get())
    );

    const validatedItems = [];
    let serverTotalPaise = 0;

    for (let i = 0; i < productDocs.length; i++) {
      const productDoc = productDocs[i];
      const clientItem = aggregatedItems[i];

      if (!productDoc.exists) {
        return NextResponse.json(
          { error: `Product "${clientItem.name}" is no longer available` },
          { status: 400 }
        );
      }

      const productData = productDoc.data()!;

      if (productData.isActive === false) {
        return NextResponse.json(
          { error: `Product "${productData.name}" is no longer available` },
          { status: 400 }
        );
      }

      const qty = clientItem.quantity;

      // Stock validation
      if (productData.stock !== undefined && productData.stock !== null) {
        if (productData.stock === 0) {
          return NextResponse.json(
            { error: `"${productData.name}" is out of stock` },
            { status: 400 }
          );
        }
        if (productData.stock < qty) {
          return NextResponse.json(
            { error: `Only ${productData.stock} unit(s) of "${productData.name}" available` },
            { status: 400 }
          );
        }
      }

      const serverPrice = Number(productData.price) || 0;
      const itemPaise = Math.round(serverPrice * 100);
      serverTotalPaise += itemPaise * qty;

      validatedItems.push({
        id: productDoc.id,
        name: productData.name,
        price: serverPrice,  // Always use server price
        quantity: qty,
        image: productData.image || null,
        category: productData.category || null,
      });
    }

    const serverTotal = Math.round(serverTotalPaise) / 100;

    // Server-side coupon validation (if coupon code provided)
    let serverDiscountPaise = 0;
    let appliedCouponCode: string | null = null;

    if (orderDetails.couponCode) {
      const normalizedCode = String(orderDetails.couponCode).trim().toUpperCase();
      const couponDoc = await adminDb.collection('coupons').doc(normalizedCode).get();

      if (couponDoc.exists) {
        const coupon = couponDoc.data()!;
        const isValid =
          coupon.isActive !== false &&
          (!coupon.expiresAt || new Date(coupon.expiresAt) > new Date()) &&
          (!coupon.minOrderAmount || serverTotal >= coupon.minOrderAmount) &&
          (coupon.usageLimit === undefined || coupon.usageLimit === null || (coupon.usedCount || 0) < coupon.usageLimit);

        if (isValid) {
          if (coupon.type === 'percentage') {
            serverDiscountPaise = Math.round((serverTotalPaise * coupon.value) / 100);
            if (coupon.maxDiscount) {
              serverDiscountPaise = Math.min(serverDiscountPaise, Math.round(coupon.maxDiscount * 100));
            }
          } else if (coupon.type === 'fixed') {
            serverDiscountPaise = Math.min(Math.round(coupon.value * 100), serverTotalPaise);
          }
          serverDiscountPaise = Math.min(serverDiscountPaise, serverTotalPaise);
          appliedCouponCode = normalizedCode;
        }
      }
      // If coupon is invalid, we silently ignore it (don't block order) — discount is just 0
    }

    const serverDiscount = Math.round(serverDiscountPaise / 100);
    const finalTotal = Math.max(0, Math.round((serverTotalPaise - serverDiscount * 100) / 100));

    const orderData = {
      items: validatedItems,
      shipping: orderDetails.shipping,
      subtotal: serverTotal,
      discount: serverDiscount,
      total: finalTotal, // Always use server-calculated total
      couponCode: appliedCouponCode,
      paymentMethod: orderDetails.paymentMethod === 'COD' ? 'COD' : 'ONLINE',
      status: orderDetails.paymentMethod === 'COD' ? 'Confirmed' : 'Pending',
      paymentStatus: 'Pending',
      userEmail: sessionUserEmail || orderDetails.shipping?.email || '',
      userId: sessionUserId || null,
      createdAt: new Date().toISOString(),
      orderNumber: `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };

    // Save order to Firestore
    const orderRef = await adminDb.collection('orders').add(orderData);

    // Increment coupon usage count (fire-and-forget)
    if (appliedCouponCode) {
      adminDb.collection('coupons').doc(appliedCouponCode).update({
        usedCount: FieldValue.increment(1)
      }).catch(err => console.error('Failed to increment coupon usage:', err));
    }

    // Deduct stock for each item (fire-and-forget, don't block response)
    Promise.all(
      validatedItems.map(item =>
        adminDb.collection('products').doc(item.id).update({
          stock: FieldValue.increment(-item.quantity)
        }).catch(err => console.error(`Stock update failed for product ${item.id}:`, err))
      )
    ).catch(console.error);

    // Fire-and-forget confirmation email
    if (orderData.shipping?.email) {
      sendEmail(
        orderData.shipping.email,
        `Order Confirmation: ${orderData.orderNumber}`,
        generateOrderPlacedEmailHtml(orderData as any)
      ).catch(e => console.error('Email send error (non-critical):', e));
    }

    return NextResponse.json({
      success: true,
      orderId: orderRef.id,
      documentId: orderRef.id,
      subtotal: serverTotal,
      discount: serverDiscount,
      total: finalTotal,
    });

  } catch (error: unknown) {
    console.error('Error creating order:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
