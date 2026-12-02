import { NextResponse } from 'next/server';
import { adminDb, adminAuth } from '@/lib/firebase/admin';
import { cookies } from 'next/headers';
import { Review } from '@/types';

export const maxDuration = 20;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { productId, customerName, rating, title, description, website } = body || {};

    // Honeypot anti-spam check
    if (website && String(website).trim() !== '') {
      return NextResponse.json({ error: 'Spam detected' }, { status: 400 });
    }

    if (!productId || typeof productId !== 'string') {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
    }

    const cleanName = String(customerName || '').trim();
    const cleanTitle = String(title || '').trim();
    const cleanDesc = String(description || '').trim();
    const numericRating = Number(rating);

    if (cleanName.length < 2 || cleanName.length > 80) {
      return NextResponse.json({ error: 'Please enter your name (2–80 characters).' }, { status: 400 });
    }
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return NextResponse.json({ error: 'Please select a rating between 1 and 5 stars.' }, { status: 400 });
    }
    if (cleanTitle.length < 3 || cleanTitle.length > 120) {
      return NextResponse.json({ error: 'Review title must be 3–120 characters.' }, { status: 400 });
    }
    if (cleanDesc.length < 10 || cleanDesc.length > 1500) {
      return NextResponse.json({ error: 'Review description must be 10–1500 characters.' }, { status: 400 });
    }

    const productRef = adminDb.collection('products').doc(productId);
    const productDoc = await productRef.get();
    if (!productDoc.exists) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Check optional authenticated session for verified purchase & duplicate protection
    let sessionEmail: string | null = null;
    try {
      const cookieStore = await cookies();
      const session = cookieStore.get('__session')?.value;
      if (session) {
        const decoded = await adminAuth.verifySessionCookie(session, false);
        sessionEmail = decoded.email?.toLowerCase() || null;
      }
    } catch {
      // Guest review allowed — verifiedPurchase remains false
    }

    const productData = productDoc.data() || {};
    const existingReviews: Review[] = Array.isArray(productData.reviewsList) ? productData.reviewsList : [];

    // Duplicate submission protection (same email or same name+title within 24h)
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const isDuplicate = existingReviews.some(r => {
      const createdMs = new Date(r.createdAt).getTime();
      if (sessionEmail && r.userEmail && r.userEmail.toLowerCase() === sessionEmail) {
        return true;
      }
      return (
        createdMs > oneDayAgo &&
        (r.customerName || '').toLowerCase() === cleanName.toLowerCase() &&
        (r.title || '').toLowerCase() === cleanTitle.toLowerCase()
      );
    });

    if (isDuplicate) {
      return NextResponse.json(
        { error: 'You have already submitted a review for this product.' },
        { status: 409 }
      );
    }

    // Verified purchase check against actual orders when logged in
    let verifiedPurchase = false;
    if (sessionEmail) {
      const [byUserEmail, byShippingEmail] = await Promise.all([
        adminDb.collection('orders').where('userEmail', '==', sessionEmail).get(),
        adminDb.collection('orders').where('shipping.email', '==', sessionEmail).get(),
      ]);
      const allDocs = [...byUserEmail.docs, ...byShippingEmail.docs];
      verifiedPurchase = allDocs.some(d => {
        const o = d.data();
        if ((o.status || '').toUpperCase() === 'CANCELLED') return false;
        return Array.isArray(o.items) && o.items.some((item: { id: string }) => item.id === productId);
      });
    }

    const newReview: Review = {
      id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      productId,
      customerName: cleanName,
      userEmail: sessionEmail || undefined,
      title: cleanTitle,
      rating: numericRating,
      description: cleanDesc,
      status: 'pending',
      verifiedPurchase,
      createdAt: new Date().toISOString(),
    };

    const updatedList = [...existingReviews, newReview];
    await productRef.update({ reviewsList: updatedList });

    return NextResponse.json({
      success: true,
      message: 'Thank you! Your review has been submitted and is awaiting moderation.',
      review: { ...newReview, userEmail: undefined },
    });
  } catch (error: unknown) {
    console.error('Review submission error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to submit review' },
      { status: 500 }
    );
  }
}
