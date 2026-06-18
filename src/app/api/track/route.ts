import { NextResponse } from 'next/server';

const ALLOWED_EVENT_TYPES = ['PAGE_VIEW', 'FLIGHT_SEARCH', 'OUTBOUND_LINK_CLICK'];
const MAX_STRING_LEN = 500;

function sanitize(val: unknown): unknown {
  if (typeof val === 'string') return val.slice(0, MAX_STRING_LEN);
  if (typeof val === 'number' || typeof val === 'boolean') return val;
  if (val === null || val === undefined) return null;
  if (Array.isArray(val)) return val.slice(0, 20).map(sanitize);
  if (typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      out[k] = sanitize(v);
    }
    return out;
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const event = await request.json();

    const type = typeof event.type === 'string' ? event.type : '';
    if (!ALLOWED_EVENT_TYPES.includes(type)) {
      return NextResponse.json({ error: 'Invalid event type' }, { status: 400 });
    }

    const logEntry = {
      type,
      path: typeof event.path === 'string' ? event.path.slice(0, 200) : '',
      userId: typeof event.userId === 'string' ? event.userId.slice(0, 100) : '',
      data: sanitize(event.data),
      clientTimestamp: typeof event.clientTimestamp === 'string' ? event.clientTimestamp.slice(0, 30) : '',
      serverTimestamp: new Date().toISOString(),
      userAgent: request.headers.get('user-agent')?.slice(0, 300) || 'Unknown',
    };

    console.log('[TRACKING LOG]', JSON.stringify(logEntry));

    return NextResponse.json({ status: 'success' });
  } catch (error) {
    console.error('Tracking API Error:', error);
    return NextResponse.json({ error: 'Failed to log event' }, { status: 500 });
  }
}
