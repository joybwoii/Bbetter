import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { adminAuth } from '@/lib/firebase/admin';
import { cookies } from 'next/headers';
import { Order } from '@/types';

function serializeOrder(doc: FirebaseFirestore.DocumentSnapshot): Order {
  const data = doc.data() || {};
  let createdAt = data.createdAt;

  if (createdAt && typeof createdAt.toDate === 'function') {
    createdAt = createdAt.toDate().toISOString();
  } else if (createdAt && createdAt.seconds) {
    createdAt = new Date(createdAt.seconds * 1000).toISOString();
  } else if (createdAt instanceof Date) {
    createdAt = createdAt.toISOString();
  }

  return { id: doc.id, ...data, createdAt } as Order;
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get('__session')?.value;

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify session cookie
    let decodedClaims;
    try {
      decodedClaims = await adminAuth.verifySessionCookie(session, true);
    } catch {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const userEmail = decodedClaims.email;
    if (!userEmail) {
      return NextResponse.json({ error: 'No email on session' }, { status: 400 });
    }

    // Query by userEmail field
    const byUserEmailSnapshot = await adminDb
      .collection('orders')
      .where('userEmail', '==', userEmail)
      .get();

    // Query by shipping.email field
    const byShippingEmailSnapshot = await adminDb
      .collection('orders')
      .where('shipping.email', '==', userEmail)
      .get();

    const ordersMap = new Map<string, Order>();

    byUserEmailSnapshot.docs.forEach(doc => {
      ordersMap.set(doc.id, serializeOrder(doc));
    });

    byShippingEmailSnapshot.docs.forEach(doc => {
      if (!ordersMap.has(doc.id)) {
        ordersMap.set(doc.id, serializeOrder(doc));
      }
    });

    const orders = Array.from(ordersMap.values()).sort((a, b) => {
      const timeA = new Date(a.createdAt || 0).getTime() || 0;
      const timeB = new Date(b.createdAt || 0).getTime() || 0;
      return timeB - timeA;
    });

    return NextResponse.json({ orders });
  } catch (error: any) {
    console.error('Error fetching user orders:', error);
    return NextResponse.json({ error: `Internal Server Error: ${error.message}` }, { status: 500 });
  }
}
