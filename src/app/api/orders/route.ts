import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { sendEmail, generateOrderPlacedEmailHtml } from '@/lib/email';

export async function POST(request: Request) {
  try {
    // Guest checkout enabled - no auth required

    const { orderDetails } = await request.json();

    if (!orderDetails || !orderDetails.items || !orderDetails.shipping) {
      return NextResponse.json({ error: 'Missing order details' }, { status: 400 });
    }

    const orderData = {
      ...orderDetails,
      userEmail: orderDetails.userEmail || orderDetails.shipping?.email || '',
      status: orderDetails.paymentMethod === 'COD' ? 'Confirmed' : 'Pending',
      paymentStatus: 'Pending',
      createdAt: new Date().toISOString(),
      orderNumber: `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    };

    // Create order in Firestore with a timeout
    const orderPromise = adminDb.collection('orders').add(orderData);
    const orderRef = await Promise.race([
      orderPromise,
      new Promise((_, reject) => setTimeout(() => reject(new Error('Database timeout')), 8000))
    ]) as FirebaseFirestore.DocumentReference;

    // Send order confirmation email with a timeout
    if (orderDetails.shipping?.email) {
      const emailPromise = sendEmail(
        orderDetails.shipping.email,
        `Order Confirmation: ${orderData.orderNumber}`,
        generateOrderPlacedEmailHtml(orderData)
      );
      
      // Don't await email forever, timeout after 3 seconds
      await Promise.race([
        emailPromise,
        new Promise(resolve => setTimeout(() => resolve({ success: false, error: 'Email timeout' }), 3000))
      ]).catch(e => console.error('Email error:', e));
    }

    return NextResponse.json({ 
      success: true, 
      orderId: orderRef.id, 
      documentId: orderRef.id 
    });

  } catch (error: unknown) {
    console.error('Error creating order:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Internal Server Error' }, { status: 500 });
  }
}
