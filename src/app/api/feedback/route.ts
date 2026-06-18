import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const feedback = await request.json();

    const rating = typeof feedback.rating === 'number' ? Math.min(Math.max(Math.round(feedback.rating), 1), 5) : null;
    if (!rating) {
      return NextResponse.json({ error: 'Valid rating (1-5) is required' }, { status: 400 });
    }

    const logEntry = {
      rating,
      comments: typeof feedback.comments === 'string' ? feedback.comments.slice(0, 2000) : '',
      path: typeof feedback.path === 'string' ? feedback.path.slice(0, 200) : '',
      timestamp: new Date().toISOString(),
      userAgent: request.headers.get('user-agent')?.slice(0, 300) || 'Unknown',
    };

    console.log('[FEEDBACK LOG]', JSON.stringify(logEntry));

    return NextResponse.json({ status: 'success' });
  } catch (error) {
    console.error('Feedback API Error:', error);
    return NextResponse.json({ error: 'Failed to submit feedback' }, { status: 500 });
  }
}
