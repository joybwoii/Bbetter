import { NextResponse } from 'next/server';
import { adminDb, adminAuth } from '@/lib/firebase/admin';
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

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json({ error: 'Order ID required' }, { status: 400 });
    }

    // Verify session cookie
    const cookieStore = await cookies();
    const session = cookieStore.get('__session')?.value;

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let decodedClaims;
    try {
      decodedClaims = await adminAuth.verifySessionCookie(session, false);
    } catch {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const userEmail = decodedClaims.email;
    const userId = decodedClaims.uid;

    if (!userEmail) {
      return NextResponse.json({ error: 'No email on session' }, { status: 400 });
    }

    // Fetch the specific order
    const doc = await adminDb.collection('orders').doc(id).get();

    if (!doc.exists) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const data = doc.data() || {};

    // Verify ownership — check userEmail, userId, AND shipping.email
    const orderUserEmail = (data.userEmail || '').toLowerCase();
    const orderUserId = data.userId || null;
    const orderShippingEmail = (data.shipping?.email || '').toLowerCase();
    const requestEmail = userEmail.toLowerCase();

    const isOwner =
      orderUserEmail === requestEmail ||
      orderShippingEmail === requestEmail ||
      (orderUserId && orderUserId === userId);

    if (!isOwner) {
      return NextResponse.json({ error: 'Forbidden: You do not own this order' }, { status: 403 });
    }

    const order = serializeOrder(doc);

    return NextResponse.json({ order });
  } catch (error) {
    console.error('Error fetching order by ID:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
