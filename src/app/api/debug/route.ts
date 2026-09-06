import { NextResponse } from 'next/server';
import { adminDb, adminAuth } from '@/lib/firebase/admin';
import { cookies } from 'next/headers';
import { verifyAdmin } from '@/lib/actions/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get('__session')?.value;
    
    let adminVerification = 'skipped';
    let adminError = null;
    try {
      await verifyAdmin();
      adminVerification = 'success';
    } catch (e: any) {
      adminVerification = 'failed';
      adminError = e.message;
    }

    const productsSnap = await adminDb.collection('products').get();
    const ordersSnap = await adminDb.collection('orders').limit(5).get();

    return NextResponse.json({
      sessionLength: session ? session.length : 0,
      adminVerification,
      adminError,
      productsCount: productsSnap.size,
      ordersCount: ordersSnap.size,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      hasServiceAccount: !!process.env.FIREBASE_SERVICE_ACCOUNT_KEY
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message });
  }
}
