import { NextResponse } from 'next/server';
import { adminDb, adminAuth } from '@/lib/firebase/admin';
import { cookies } from 'next/headers';
import { SavedAddress } from '@/types';

export const dynamic = 'force-dynamic';

async function getSessionUser() {
  const cookieStore = await cookies();
  const session = cookieStore.get('__session')?.value;
  if (!session) return null;
  try {
    return await adminAuth.verifySessionCookie(session, false);
  } catch {
    return null;
  }
}

export async function GET() {
  const decoded = await getSessionUser();
  if (!decoded) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const userDoc = await adminDb.collection('users').doc(decoded.uid).get();
    const data = userDoc.exists ? userDoc.data() || {} : {};
    return NextResponse.json({
      profile: {
        id: decoded.uid,
        email: decoded.email || data.email || '',
        displayName: data.displayName || decoded.name || '',
        firstName: data.firstName || '',
        lastName: data.lastName || '',
        phone: data.phone || '',
        addresses: Array.isArray(data.addresses) ? data.addresses : [],
        wishlist: Array.isArray(data.wishlist) ? data.wishlist : [],
        createdAt: data.createdAt || null,
      },
    });
  } catch (error: unknown) {
    console.error('Account GET error:', error);
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const decoded = await getSessionUser();
  if (!decoded) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const updates: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };

    if (typeof body.displayName === 'string') {
      const name = body.displayName.trim();
      if (name.length < 2 || name.length > 80) {
        return NextResponse.json({ error: 'Name must be 2–80 characters.' }, { status: 400 });
      }
      updates.displayName = name;
      const parts = name.split(/\s+/);
      updates.firstName = parts[0] || '';
      updates.lastName = parts.slice(1).join(' ');
    }

    if (typeof body.phone === 'string') {
      const cleanPhone = body.phone.replace(/[\s-]/g, '');
      if (cleanPhone && !/^[0-9]{10,15}$/.test(cleanPhone)) {
        return NextResponse.json({ error: 'Please enter a valid 10–15 digit phone number.' }, { status: 400 });
      }
      updates.phone = cleanPhone;
    }

    if (Array.isArray(body.addresses)) {
      const validatedAddresses: SavedAddress[] = body.addresses.slice(0, 10).map((addr: SavedAddress) => ({
        id: String(addr.id || `addr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
        label: String(addr.label || 'Home').slice(0, 30),
        firstName: String(addr.firstName || '').trim().slice(0, 50),
        lastName: String(addr.lastName || '').trim().slice(0, 50),
        address: String(addr.address || '').trim().slice(0, 200),
        apartment: String(addr.apartment || '').trim().slice(0, 100),
        city: String(addr.city || '').trim().slice(0, 60),
        state: String(addr.state || '').trim().slice(0, 60),
        pinCode: String(addr.pinCode || '').trim().slice(0, 10),
        phone: String(addr.phone || '').trim().slice(0, 15),
        isDefault: !!addr.isDefault,
      }));
      updates.addresses = validatedAddresses;
    }

    if (Array.isArray(body.wishlist)) {
      updates.wishlist = body.wishlist.filter((id: unknown) => typeof id === 'string').slice(0, 100);
    }

    await adminDb.collection('users').doc(decoded.uid).set(updates, { merge: true });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error('Account PUT error:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}
