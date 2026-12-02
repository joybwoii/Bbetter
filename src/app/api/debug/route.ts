import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { cookies } from 'next/headers';
import { verifyAdmin } from '@/lib/actions/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await verifyAdmin();
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unauthorized';
    return NextResponse.json({ error: msg }, { status: msg.includes('Forbidden') ? 403 : 401 });
  }

  try {
    const cookieStore = await cookies();
    const session = cookieStore.get('__session')?.value;

    const [productsSnap, ordersSnap] = await Promise.all([
      adminDb.collection('products').get(),
      adminDb.collection('orders').limit(5).get(),
    ]);

    return NextResponse.json({
      sessionPresent: !!session,
      adminVerification: 'success',
      productsCount: productsSnap.size,
      ordersCount: ordersSnap.size,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      hasServiceAccount: !!process.env.FIREBASE_SERVICE_ACCOUNT_KEY,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Debug check failed' },
      { status: 500 }
    );
  }
}
