import { POST } from '@/app/api/track/route';

function makeRequest(body: Record<string, unknown>): Request {
  return new Request('http://localhost/api/track', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'TestAgent/1.0',
    },
    body: JSON.stringify(body),
  });
}

describe('POST /api/track', () => {
  let consoleSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleSpy = jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  it('returns success for a valid tracking event', async () => {
    const event = { type: 'PAGE_VIEW', path: '/', userId: 'u1' };
    const res = await POST(makeRequest(event));
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.status).toBe('success');
  });

  it('logs the event with a server timestamp and user agent', async () => {
    const event = { type: 'FLIGHT_SEARCH', path: '/flight/AA123', data: { flight: 'AA123' } };
    await POST(makeRequest(event));

    expect(consoleSpy).toHaveBeenCalledTimes(1);
    const logArg = consoleSpy.mock.calls[0][1];
    const parsed = JSON.parse(logArg);
    expect(parsed.type).toBe('FLIGHT_SEARCH');
    expect(parsed.serverTimestamp).toBeDefined();
    expect(parsed.userAgent).toBe('TestAgent/1.0');
  });

  it('uses "Unknown" when User-Agent header is absent', async () => {
    const req = new Request('http://localhost/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'PAGE_VIEW' }),
    });
    await POST(req);

    const parsed = JSON.parse(consoleSpy.mock.calls[0][1]);
    expect(parsed.userAgent).toBe('Unknown');
  });

  it('returns 500 for invalid JSON body', async () => {
    const req = new Request('http://localhost/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{{bad',
    });
    const res = await POST(req);
    expect(res.status).toBe(500);

    const json = await res.json();
    expect(json.error).toMatch(/failed/i);
  });
});
