import { NextResponse } from 'next/server';

interface LogOptions {
  label: string;
  errorMessage?: string;
}

/**
 * Creates a POST handler that logs incoming JSON payloads with a server-side
 * timestamp and user-agent, then returns a success response.
 */
export function createEventLogHandler({ label, errorMessage }: LogOptions) {
  return async function POST(request: Request) {
    try {
      const payload = await request.json();

      const logEntry = {
        ...payload,
        timestamp: new Date().toISOString(),
        userAgent: request.headers.get('user-agent') || 'Unknown',
      };

      console.log(`[${label}]`, JSON.stringify(logEntry));

      return NextResponse.json({ status: 'success' });
    } catch (error) {
      console.error(`${label} API Error:`, error);
      return NextResponse.json(
        { error: errorMessage || `Failed to log ${label.toLowerCase()} event` },
        { status: 500 }
      );
    }
  };
}
