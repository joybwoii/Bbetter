'use server';

import { adminAuth, adminDb } from '../firebase/admin';
import { cookies } from 'next/headers';

export async function registerUser(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const fullName = formData.get('name') as string;
  const firstName = (formData.get('firstName') as string) || fullName?.split(' ')[0] || '';
  const lastName = (formData.get('lastName') as string) || fullName?.split(' ').slice(1).join(' ') || '';

  if (!email || !password) {
    return { error: 'Email and password are required' };
  }

  if (password.length < 6) {
    return { error: 'Password must be at least 6 characters long' };
  }

  try {
    const userRecord = await adminAuth.createUser({
      email,
      password,
      displayName: fullName || `${firstName} ${lastName}`.trim(),
    });

    await adminDb.collection('users').doc(userRecord.uid).set({
      uid: userRecord.uid,
      email,
      firstName,
      lastName,
      displayName: fullName || `${firstName} ${lastName}`.trim(),
      role: email.toLowerCase() === 'adminbbetter@gmail.com' ? 'ADMIN' : 'USER',
      createdAt: new Date().toISOString(),
      cart: [],
    });

    return { success: true, uid: userRecord.uid };
  } catch (error: unknown) {
    console.error('Registration error:', error);
    if (error instanceof Error && 'code' in error && (error as NodeJS.ErrnoException).code === 'auth/email-already-exists') {
      return { error: 'This email is already registered' };
    }
    return { error: error instanceof Error ? error.message : 'Failed to register' };
  }
}

export async function loginUser(idToken: string) {
  const cookieStore = await cookies();
  const expiresIn = 60 * 60 * 24 * 5 * 1000;

  try {
    const sessionCookie = await adminAuth.createSessionCookie(idToken, { expiresIn });
    cookieStore.set('__session', sessionCookie, {
      maxAge: expiresIn / 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });
    return { success: true };
  } catch (error) {
    console.error('Login session error:', error);
    return { error: 'Failed to create session' };
  }
}

export async function logoutUser() {
  const cookieStore = await cookies();
  cookieStore.delete('__session');
  return { success: true };
}

export async function verifyAdmin() {
  const cookieStore = await cookies();
  const session = cookieStore.get('__session')?.value;

  if (!session) {
    throw new Error('Unauthorized: No session token');
  }

  let decodedClaims;
  try {
    decodedClaims = await adminAuth.verifySessionCookie(session, true);
  } catch {
    throw new Error('Unauthorized: Invalid or expired session');
  }

  const userEmail = decodedClaims.email?.toLowerCase().trim();

  // If this is the hardcoded admin email, let them through immediately
  // without even checking the database user record to prevent 'Unauthorized' errors.
  if (userEmail === 'adminbbetter@gmail.com') {
    return {
      uid: decodedClaims.uid,
      email: decodedClaims.email,
      role: 'ADMIN',
    };
  }

  const userDoc = await adminDb.collection('users').doc(decodedClaims.uid).get();

  if (!userDoc.exists) {
    throw new Error('Unauthorized: User record not found');
  }

  const userData = userDoc.data();

  // ENFORCE role check — only ADMIN role passes
  if (userData?.role !== 'ADMIN') {
    throw new Error('Forbidden: Admin access required');
  }

  return {
    uid: decodedClaims.uid,
    email: decodedClaims.email,
    role: userData?.role,
  };
}

export async function verifyUser() {
  const cookieStore = await cookies();
  const session = cookieStore.get('__session')?.value;

  if (!session) {
    throw new Error('Unauthorized: No session token');
  }

  try {
    const decodedClaims = await adminAuth.verifySessionCookie(session, true);
    return {
      uid: decodedClaims.uid,
      email: decodedClaims.email,
    };
  } catch {
    throw new Error('Unauthorized: Invalid session');
  }
}
