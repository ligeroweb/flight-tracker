import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

export async function POST(request: Request) {
  try {
    const feedback = await request.json();
    
    // Add server-side timestamp
    const logEntry = {
      ...feedback,
      timestamp: new Date().toISOString(),
      userAgent: request.headers.get('user-agent') || 'Unknown',
    };
    
    const logFilePath = path.join(process.cwd(), 'feedback-logs.json');
    try {
      await fs.appendFile(logFilePath, JSON.stringify(logEntry) + '\n');
    } catch (fsError) {
      console.warn('Failed to write feedback-logs.json on read-only system:', logEntry);
    }

    return NextResponse.json({ status: 'success' });
  } catch (error) {
    console.error('Feedback API Error:', error);
    return NextResponse.json({ error: 'Failed to submit feedback' }, { status: 500 });
  }
}
