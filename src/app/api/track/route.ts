import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const event = await request.json();
    
    // Add server-side timestamp
    const logEntry = {
      ...event,
      serverTimestamp: new Date().toISOString(),
      userAgent: request.headers.get('user-agent') || 'Unknown',
    };
    
    // Log directly to server console (visible in Vercel Logs)
    console.log('[TRACKING LOG]', JSON.stringify(logEntry));

    return NextResponse.json({ status: 'success' });
  } catch (error) {
    console.error('Tracking API Error:', error);
    return NextResponse.json({ error: 'Failed to log event' }, { status: 500 });
  }
}
