import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const feedback = await request.json();
    
    // Add server-side timestamp
    const logEntry = {
      ...feedback,
      timestamp: new Date().toISOString(),
      userAgent: request.headers.get('user-agent') || 'Unknown',
    };
    
    // Log directly to server console (visible in Vercel Logs)
    console.log('[FEEDBACK LOG]', JSON.stringify(logEntry));

    return NextResponse.json({ status: 'success' });
  } catch (error) {
    console.error('Feedback API Error:', error);
    return NextResponse.json({ error: 'Failed to submit feedback' }, { status: 500 });
  }
}
