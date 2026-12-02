import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { verifyAdmin } from '@/lib/actions/auth';

export async function GET() {
  try {
    await verifyAdmin();
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unauthorized';
    return NextResponse.json({ error: msg }, { status: msg.includes('Forbidden') ? 403 : 401 });
  }

  try {
    const usersSnapshot = await adminDb.collection('users').get();

    if (usersSnapshot.empty) {
      return NextResponse.json({ message: 'No users found to promote.' });
    }

    const batch = adminDb.batch();
    const promotedEmails: string[] = [];

    usersSnapshot.docs.forEach(doc => {
      const email = doc.data().email?.toLowerCase();
      if (email === 'adminbbetter@gmail.com') {
        batch.update(doc.ref, { role: 'ADMIN' });
        promotedEmails.push(doc.data().email);
      } else {
        batch.update(doc.ref, { role: 'USER' });
      }
    });

    await batch.commit();

    return NextResponse.json({
      success: true,
      message: 'Successfully ensured only adminbbetter@gmail.com is ADMIN',
      adminUsers: promotedEmails,
    });
  } catch (error: unknown) {
    console.error('Promotion error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to promote users' },
      { status: 500 }
    );
  }
}
