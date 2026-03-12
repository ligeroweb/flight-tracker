import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

export async function POST(request: Request) {
  try {
    const event = await request.json();
    
    // Add server-side timestamp
    const logEntry = {
      ...event,
      serverTimestamp: new Date().toISOString(),
      userAgent: request.headers.get('user-agent') || 'Unknown',
    };
    
    const logFilePath = path.join(process.cwd(), 'tracking-logs.json');
    try {
      await fs.appendFile(logFilePath, JSON.stringify(logEntry) + '\n');
    } catch (fsError) {
      console.warn('Failed to write tracking-logs.json on read-only system:', logEntry);
    }

    return NextResponse.json({ status: 'success' });
  } catch (error) {
    console.error('Tracking API Error:', error);
    return NextResponse.json({ error: 'Failed to log event' }, { status: 500 });
  }
}
