import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  const startTime = Date.now();

  try {
    // Minimal Firestore connectivity check — just ping without returning data
    await adminDb.collection('_health').limit(1).get();

    return NextResponse.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      latency_ms: Date.now() - startTime,
      services: {
        firestore: 'connected',
      },
    });
  } catch (error) {
    console.error('Health check failed:', error);
    return NextResponse.json(
      {
        status: 'degraded',
        timestamp: new Date().toISOString(),
        latency_ms: Date.now() - startTime,
        services: {
          firestore: 'disconnected',
        },
        // Never expose error details in production
        message: 'One or more services are unavailable',
      },
      { status: 503 }
    );
  }
}
