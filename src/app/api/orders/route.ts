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

    // Server-side price & stock validation — fetch real data from DB
    const productIds: string[] = orderDetails.items.map((i: { id: string }) => i.id);
    const productDocs = await Promise.all(
      productIds.map((id: string) => adminDb.collection('products').doc(id).get())
    );

    const validatedItems = [];
    let serverTotal = 0;

    for (let i = 0; i < productDocs.length; i++) {
      const productDoc = productDocs[i];
      const clientItem = orderDetails.items[i];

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

      const qty = Math.max(1, parseInt(String(clientItem.quantity)) || 1);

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

      const serverPrice = productData.price;
      serverTotal += serverPrice * qty;

      validatedItems.push({
        id: productDoc.id,
        name: productData.name,
        price: serverPrice,  // Always use server price
        quantity: qty,
        image: productData.image || null,
        category: productData.category || null,
      });
    }

    const orderData = {
      items: validatedItems,
      shipping: orderDetails.shipping,
      total: serverTotal, // Always use server-calculated total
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
      total: serverTotal,
    });

  } catch (error: unknown) {
    console.error('Error creating order:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
