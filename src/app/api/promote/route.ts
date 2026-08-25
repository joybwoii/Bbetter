import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';

export async function GET(request: Request) {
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
        // Ensure other users are demoted to USER just in case
        batch.update(doc.ref, { role: 'USER' });
      }
    });

    await batch.commit();

    return NextResponse.json({ 
      success: true, 
      message: 'Successfully ensured only adminbbetter@gmail.com is ADMIN',
      adminUsers: promotedEmails
    });
  } catch (error: any) {
    console.error('Promotion error:', error);
    return NextResponse.json({ error: error.message || 'Failed to promote users' }, { status: 500 });
  }
}
