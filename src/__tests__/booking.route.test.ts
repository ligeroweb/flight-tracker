import { POST } from '@/app/api/booking/route';

// Stable crypto.randomUUID for deterministic assertions
const MOCK_UUID = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
jest.spyOn(globalThis.crypto, 'randomUUID').mockReturnValue(MOCK_UUID as `${string}-${string}-${string}-${string}-${string}`);

function makeRequest(body: Record<string, unknown>): Request {
  return new Request('http://localhost/api/booking', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/booking', () => {
  it('returns 400 when origin is missing', async () => {
    const res = await POST(makeRequest({ destination: 'LAX' }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/missing required/i);
  });

  it('returns 400 when destination is missing', async () => {
    const res = await POST(makeRequest({ origin: 'JFK' }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/missing required/i);
  });

  it('returns success with booking links for valid input', async () => {
    const res = await POST(makeRequest({ origin: 'JFK', destination: 'LAX', date: '2025-07-04' }));
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.status).toBe('success');
    expect(json.data.trackingId).toBe(`OT-${MOCK_UUID}`);
    expect(json.data.links).toHaveLength(2);

    const bookingLink = json.data.links.find((l: { name: string }) => l.name === 'Booking.com');
    expect(bookingLink).toBeDefined();
    expect(bookingLink.url).toContain('JFK.AIRPORT-LAX.AIRPORT');
    expect(bookingLink.url).toContain('2025-07-04');

    const expediaLink = json.data.links.find((l: { name: string }) => l.name === 'Expedia.com');
    expect(expediaLink).toBeDefined();
    expect(expediaLink.url).toContain('from%3AJFK');
    expect(expediaLink.url).toContain('to%3ALAX');
    expect(expediaLink.url).toContain('07%2F04%2F2025');
  });

  it('defaults to today when date is not provided', async () => {
    const res = await POST(makeRequest({ origin: 'SFO', destination: 'ORD' }));
    const json = await res.json();

    expect(json.status).toBe('success');
    const today = new Date().toISOString().split('T')[0];
    const bookingLink = json.data.links.find((l: { name: string }) => l.name === 'Booking.com');
    expect(bookingLink.url).toContain(today);
  });

  it('defaults to today when date is an invalid format', async () => {
    const res = await POST(makeRequest({ origin: 'ATL', destination: 'DEN', date: 'notadate' }));
    const json = await res.json();

    expect(json.status).toBe('success');
    const today = new Date().toISOString().split('T')[0];
    const bookingLink = json.data.links.find((l: { name: string }) => l.name === 'Booking.com');
    expect(bookingLink.url).toContain(today);
  });

  it('returns 500 when the request body is invalid JSON', async () => {
    const req = new Request('http://localhost/api/booking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'not-json',
    });
    const res = await POST(req);
    expect(res.status).toBe(500);
  });
});
