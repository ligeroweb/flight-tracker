import { POST } from '@/app/api/feedback/route';

function makeRequest(body: Record<string, unknown>): Request {
  return new Request('http://localhost/api/feedback', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'FeedbackTest/2.0',
    },
    body: JSON.stringify(body),
  });
}

describe('POST /api/feedback', () => {
  let consoleSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleSpy = jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  it('returns success for valid feedback', async () => {
    const feedback = { rating: 5, comments: 'Great app!', path: '/' };
    const res = await POST(makeRequest(feedback));
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.status).toBe('success');
  });

  it('logs feedback with timestamp and user agent', async () => {
    const feedback = { rating: 3, comments: '', path: '/flight/UA88' };
    await POST(makeRequest(feedback));

    expect(consoleSpy).toHaveBeenCalledTimes(1);
    const parsed = JSON.parse(consoleSpy.mock.calls[0][1]);
    expect(parsed.rating).toBe(3);
    expect(parsed.path).toBe('/flight/UA88');
    expect(parsed.timestamp).toBeDefined();
    expect(parsed.userAgent).toBe('FeedbackTest/2.0');
  });

  it('uses "Unknown" user agent when header is absent', async () => {
    const req = new Request('http://localhost/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating: 4 }),
    });
    await POST(req);

    const parsed = JSON.parse(consoleSpy.mock.calls[0][1]);
    expect(parsed.userAgent).toBe('Unknown');
  });

  it('returns 500 for invalid JSON body', async () => {
    const req = new Request('http://localhost/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'not json',
    });
    const res = await POST(req);
    expect(res.status).toBe(500);

    const json = await res.json();
    expect(json.error).toMatch(/failed/i);
  });
});
