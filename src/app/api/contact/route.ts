import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { sendEmail } from '@/lib/email';

export async function POST(request: Request) {
  try {
    const { name, email, subject, message } = await request.json();
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim();
    const cleanSubject = String(subject || 'General Inquiry').trim();
    const cleanMessage = String(message || '').trim();

    if (cleanName.length < 2) {
      return NextResponse.json({ error: 'Please enter your name.' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (cleanMessage.length < 10) {
      return NextResponse.json({ error: 'Please enter a message (at least 10 characters).' }, { status: 400 });
    }

    await adminDb.collection('contact_messages').add({
      name: cleanName,
      email: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
      createdAt: new Date().toISOString(),
      status: 'new',
    });

    if (process.env.EMAIL_USER) {
      sendEmail(
        process.env.EMAIL_USER,
        `[Bbetter Contact] ${cleanSubject}`,
        `<p><strong>From:</strong> ${cleanName} (${cleanEmail})</p><p>${cleanMessage}</p>`
      ).catch(() => {});
    }

    return NextResponse.json({ success: true, message: 'Message received! Our support team will get back to you soon.' });
  } catch (error: unknown) {
    console.error('Contact form error:', error);
    return NextResponse.json({ error: 'Failed to send message. Please try again.' }, { status: 500 });
  }
}
