import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { adminDb } from '@/lib/firebase/admin';

export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const { amount, local_order_id } = await request.json();

    let authoritativeAmount = Number(amount);

    // Always prefer server-stored order total when local_order_id is provided
    if (local_order_id) {
      const orderDoc = await adminDb.collection('orders').doc(String(local_order_id)).get();
      if (!orderDoc.exists) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }
      const orderData = orderDoc.data();
      if (orderData?.paymentStatus === 'Paid') {
        return NextResponse.json({ error: 'Order is already paid' }, { status: 400 });
      }
      authoritativeAmount = Number(orderData?.total || 0);
    }

    if (!authoritativeAmount || authoritativeAmount <= 0) {
      return NextResponse.json({ error: 'Valid amount is required' }, { status: 400 });
    }

    if (!process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      return NextResponse.json(
        { error: 'Razorpay keys not configured' },
        { status: 500 }
      );
    }

    const razorpay = new Razorpay({
      key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const options = {
      amount: Math.round(authoritativeAmount * 100), // Integer paise
      currency: 'INR',
      receipt: local_order_id ? `rcpt_${local_order_id}` : `rcpt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    return NextResponse.json(order);
  } catch (error: unknown) {
    console.error('Error creating Razorpay order:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
