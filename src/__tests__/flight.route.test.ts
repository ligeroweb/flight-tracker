// Mock the FR24 SDK before importing the route
const mockFlightSummaryGet = jest.fn();
const mockLiveGetLight = jest.fn();
const mockAirportsGetFull = jest.fn();

jest.mock('@flightradar24/fr24sdk', () => ({
  Client: jest.fn().mockImplementation(() => ({
    flightSummary: { get: mockFlightSummaryGet },
    live: { getLight: mockLiveGetLight },
    airports: { getFull: mockAirportsGetFull },
  })),
}));

import { GET } from '@/app/api/flight/route';

// Save original env
const originalEnv = process.env;

beforeEach(() => {
  jest.clearAllMocks();
  process.env = { ...originalEnv, FR24_API_TOKEN: 'test-token' };
});

afterAll(() => {
  process.env = originalEnv;
});

function makeGetRequest(params: Record<string, string>): Request {
  const url = new URL('http://localhost/api/flight');
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  return new Request(url.toString());
}

describe('GET /api/flight', () => {
  it('returns 400 when no search parameters are provided', async () => {
    const res = await GET(makeGetRequest({}));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/missing/i);
  });

  it('returns configuration error when FR24_API_TOKEN is missing', async () => {
    delete process.env.FR24_API_TOKEN;
    const res = await GET(makeGetRequest({ flight: 'AA123' }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe('error');
    expect(json.data[0].airline.name).toBe('Configuration Error');
  });

  it('returns 404 when no flights are found', async () => {
    mockFlightSummaryGet.mockResolvedValue({ data: [] });
    mockLiveGetLight.mockResolvedValue([]);

    const res = await GET(makeGetRequest({ flight: 'ZZ999' }));
    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.status).toBe('not_found');
  });

  it('maps rich scheduled flight data correctly', async () => {
    const now = Math.floor(Date.now() / 1000);
    mockFlightSummaryGet.mockResolvedValue({
      data: [{
        identification: { number: { default: 'AA123' }, callsign: 'AAL123' },
        status: { generic: { status: { text: 'en-route' } } },
        airline: { name: 'American Airlines' },
        airport: {
          origin: { name: 'John F. Kennedy', code: { iata: 'JFK' }, timezone: { name: 'America/New_York' } },
          destination: { name: 'Los Angeles Intl', code: { iata: 'LAX' }, timezone: { name: 'America/Los_Angeles' } },
        },
        time: {
          scheduled: { departure: now - 3600, arrival: now + 7200 },
        },
      }],
    });
    mockLiveGetLight.mockResolvedValue([{
      flight: 'AA123',
      altitude: 35000,
      speed: 550,
    }]);

    const res = await GET(makeGetRequest({ flight: 'AA123' }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe('success');
    expect(json.data).toHaveLength(1);

    const flight = json.data[0];
    expect(flight.airline.name).toBe('American Airlines');
    expect(flight.flight.iata).toBe('AA123');
    expect(flight.departure.iata).toBe('JFK');
    expect(flight.departure.airport).toBe('John F. Kennedy');
    expect(flight.arrival.iata).toBe('LAX');
    expect(flight.arrival.airport).toBe('Los Angeles Intl');
    expect(flight.live.altitude).toBe(35000);
    expect(flight.live.speed_horizontal).toBe(550);
  });

  it('handles live-only fallback flights (no airline field)', async () => {
    mockFlightSummaryGet.mockRejectedValue(new Error('not found'));
    mockLiveGetLight.mockResolvedValue([{
      flight: 'DL405',
      altitude: 28000,
      speed: 480,
      origin: 'ATL',
      destination: 'ORD',
    }]);

    const res = await GET(makeGetRequest({ flight: 'DL405' }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe('success');
    expect(json.data).toHaveLength(1);

    const flight = json.data[0];
    expect(flight.flight.iata).toBe('DL405');
    expect(flight.departure.iata).toBe('ATL');
    expect(flight.arrival.iata).toBe('ORD');
    expect(flight.live.altitude).toBe(28000);
  });

  it('handles route-based search via origin and destination', async () => {
    const now = Math.floor(Date.now() / 1000);
    const todayFormatted = new Date().toISOString().split('T')[0];

    mockAirportsGetFull.mockResolvedValue({
      pluginData: {
        schedule: {
          departures: {
            data: [{
              flight: {
                airport: { destination: { code: { iata: 'LAX' } } },
                time: { scheduled: { departure: now } },
                identification: { number: { default: 'UA100' } },
                status: { generic: { status: { text: 'scheduled' } } },
                airline: { name: 'United Airlines' },
              },
            }],
          },
        },
      },
    });

    const res = await GET(makeGetRequest({ origin: 'SFO', destination: 'LAX', date: todayFormatted }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe('success');
  });

  it('falls back to live search when airport schedule returns no matches', async () => {
    mockAirportsGetFull.mockResolvedValue({ pluginData: { schedule: { departures: { data: [] } } } });
    mockLiveGetLight.mockResolvedValue([{
      flight: 'EK201',
      altitude: 41000,
      speed: 600,
      origin: 'DXB',
      destination: 'JFK',
    }]);

    const res = await GET(makeGetRequest({ origin: 'DXB', destination: 'JFK' }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe('success');
    expect(json.data).toHaveLength(1);
  });

  it('handles SDK exceptions gracefully', async () => {
    mockFlightSummaryGet.mockRejectedValue(new Error('SDK crash'));
    mockLiveGetLight.mockRejectedValue(new Error('SDK crash'));

    const res = await GET(makeGetRequest({ flight: 'XX000' }));
    // The outer try/catch returns an error response rather than crashing
    const json = await res.json();
    // Either a 404 not_found or an error response; both are acceptable non-crash outcomes
    expect(['not_found', 'error']).toContain(json.status);
  });
});
