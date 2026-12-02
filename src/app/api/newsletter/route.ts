import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    await adminDb.collection('newsletter_subscribers').doc(cleanEmail).set(
      {
        email: cleanEmail,
        subscribedAt: new Date().toISOString(),
        active: true,
      },
      { merge: true }
    );

    return NextResponse.json({ success: true, message: 'Subscribed successfully!' });
  } catch (error: unknown) {
    console.error('Newsletter subscription error:', error);
    return NextResponse.json({ error: 'Failed to subscribe. Please try again.' }, { status: 500 });
  }
}
