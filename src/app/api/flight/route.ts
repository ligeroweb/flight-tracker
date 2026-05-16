import { NextResponse } from 'next/server';
import dayjs from 'dayjs';
const fr24 = require('@flightradar24/fr24sdk');

const client = new fr24.Client({ apiToken: process.env.FR24_API_TOKEN || '' });

async function fetchFlightsFromFlightRadar(flightNumber: string | null, origin: string | null, destination: string | null, date: string) {
  let flights: any[] = [];

  const targetDate = dayjs(date);

  if (flightNumber) {
    const cleanFlight = flightNumber.replace(/\s+/g, '').toUpperCase();
    try {
      // Attempt to fetch flight summary for detailed scheduled/past flights
      const summary = await client.flightSummary.get(cleanFlight);
      
      // Safely extract the array regardless of the internal SDK version structure
      const flightDataArray = summary?.result?.response?.data || summary?.data || (Array.isArray(summary) ? summary : []);

      if (flightDataArray.length > 0) {
        // 1. Try to find a flight matching the target date
        let targetMatches = flightDataArray.filter((f: any) => {
          if (!f.time?.scheduled?.departure) return false;
          const depDate = dayjs.unix(f.time.scheduled.departure).format('YYYY-MM-DD');
          return depDate === targetDate.format('YYYY-MM-DD');
        });

        if (targetMatches.length > 0) {
          flights = targetMatches;
        } else {
          // 2. If no strict date match, find any actively flying flight
          const activeFlight = flightDataArray.find((f: any) => f.status?.live || f.status?.generic?.status?.text === 'active' || f.status?.generic?.status?.text === 'en-route');
          if (activeFlight) {
            flights = [activeFlight];
          } else {
            // 3. Fallback to the closest upcoming/recent flight
            const now = dayjs().unix();
            const upcoming = flightDataArray.filter((f: any) => f.time?.scheduled?.departure >= now - (12 * 3600));
            if (upcoming.length > 0) {
              upcoming.sort((a: any, b: any) => a.time.scheduled.departure - b.time.scheduled.departure);
              flights = [upcoming[0]];
            } else {
              flights = [flightDataArray[0]];
            }
          }
        }
      }
    } catch (err) {
      console.error('FlightSummary fetch error:', err);
    }

    // Attempt to enrich the rich scheduled data with live telemetry if it's currently active
    try {
      const activeFlights = await client.live.getLight({ bounds: "90,-90,-180,180", query: cleanFlight }) || [];
      if (flights.length > 0) {
        flights = flights.map(richFlight => {
          const liveMatch = activeFlights.find((af: any) => af.flight === richFlight.identification?.number?.default || af.callsign === richFlight.identification?.callsign || af.flight === cleanFlight);
          if (liveMatch) {
            return { ...richFlight, live: { altitude: liveMatch.altitude, speed_horizontal: liveMatch.speed } };
          }
          return richFlight;
        });
      } else {
        flights = activeFlights;
      }
    } catch (err) {
      console.error('Live fetch error:', err);
    }
  } else if (origin && destination) {
    const cleanOrigin = origin.trim().toUpperCase();
    const cleanDestination = destination.trim().toUpperCase();
    
    try {
      // 1. Fetch proper scheduled departures straight from the origin airport's departure board
      const airportDetails = await client.airports.getFull(cleanOrigin);
      const departures = airportDetails?.pluginData?.schedule?.departures?.data || [];
      
      const scheduledMatches = departures
        .filter((f: any) => {
          const destIata = f.flight?.airport?.destination?.code?.iata?.toUpperCase();
          const depDate = dayjs.unix(f.flight?.time?.scheduled?.departure).format('YYYY-MM-DD');
          return destIata === cleanDestination && depDate === targetDate.format('YYYY-MM-DD');
        })
        .map((f: any) => f.flight);

      flights = scheduledMatches;
    } catch (err) {
      console.error('Error fetching airport schedule:', err);
    }
    
    // 2. Fallback: Fetch active flights departing from origin (in case of schedule API issues)
    if (flights.length === 0) {
      const originFlights = (await client.live.getLight({ bounds: "90,-90,-180,180", query: cleanOrigin })) || [];
      flights = originFlights.filter((flight: any) => {
        // Live data endpoints often return the destination as a plain string instead of an object
        const rawDest = flight.destination || flight.dest;
        const destIata = typeof rawDest === 'string' ? rawDest.toUpperCase() : rawDest?.iata?.toUpperCase() || "";
        return destIata === cleanDestination;
      });
    }
  }
  return flights;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const flightNumber = searchParams.get('flight');
  const origin = searchParams.get('origin');
  const destination = searchParams.get('destination');
  const searchDate = searchParams.get('date') || dayjs().format('YYYY-MM-DD');

  // The SDK automatically uses the FR24_API_TOKEN from environment variables.
  // We'll check if it exists to provide a better error message if it's missing.
  if (!process.env.FR24_API_TOKEN) {
    console.error('Configuration Error: FR24_API_TOKEN is missing in .env.local');
    return NextResponse.json({
      status: 'error',
      data: [{
        flight_status: 'error',
        airline: { name: 'Configuration Error' },
        flight: { iata: flightNumber },
        departure: { airport: 'FR24_API_TOKEN is missing. Please add it to your .env.local file and restart the server.', iata: 'ERR', timezone: 'UTC', scheduled: new Date().toISOString() },
        arrival: { airport: 'N/A', iata: 'ERR', timezone: 'UTC', scheduled: new Date().toISOString() }
      }]
    });
  }

  try {
    if (!flightNumber && !(origin && destination)) {
      return NextResponse.json({ error: 'Missing search parameters (flight number)' }, { status: 400 });
    }

    let flights = await fetchFlightsFromFlightRadar(flightNumber, origin, destination, searchDate);

    // Fallback mechanism: if no flights are found for the current day, check the next day
    if (!flights || flights.length === 0) {
      const nextDay = dayjs(searchDate).add(1, 'day').format('YYYY-MM-DD');
      console.log(`No flights found for ${searchDate}. Checking the next day: ${nextDay}...`);
      flights = await fetchFlightsFromFlightRadar(flightNumber, origin, destination, nextDay);
    }

    if (!flights || flights.length === 0) {
      return NextResponse.json({
        status: 'not_found',
        message: 'No active or scheduled flights found for today or tomorrow. The flight may not be operating currently.'
      }, { status: 404 });
    }

    // Map the SDK response to match your frontend schema
    const mappedFlights = flights.map((flight: any) => {
      const isLiveFallback = flight.altitude !== undefined && !flight.airline;
      
      return {
        flight_status: flight.status?.generic?.status?.text || 'active',
        airline: { name: flight.airline?.name || 'Unknown Airline' },
        flight: { iata: flight.identification?.number?.default || flight.number?.iata || flight.flight || flight.callsign || 'N/A' },
        departure: {
          airport: flight.airport?.origin?.name || flight.origin?.name || (isLiveFallback && typeof flight.origin === 'string' ? flight.origin : 'Origin Airport'),
          iata: flight.airport?.origin?.code?.iata || flight.origin?.iata || (isLiveFallback && typeof flight.origin === 'string' ? flight.origin : 'N/A'),
          timezone: flight.airport?.origin?.timezone?.name || flight.origin?.timezone?.name || 'UTC',
          scheduled: flight.time?.scheduled?.departure 
            ? new Date(flight.time?.scheduled?.departure * 1000).toISOString() 
            : new Date().toISOString()
        },
        arrival: {
          airport: flight.airport?.destination?.name || flight.destination?.name || (isLiveFallback && typeof flight.destination === 'string' ? flight.destination : 'Destination Airport'),
          iata: flight.airport?.destination?.code?.iata || flight.destination?.iata || (isLiveFallback && typeof flight.destination === 'string' ? flight.destination : 'N/A'),
          timezone: flight.airport?.destination?.timezone?.name || flight.destination?.timezone?.name || 'UTC',
          scheduled: flight.time?.scheduled?.arrival 
            ? new Date(flight.time?.scheduled?.arrival * 1000).toISOString() 
            : new Date().toISOString()
        },
        live: {
            altitude: flight.live?.altitude !== undefined ? flight.live.altitude : (flight.altitude || 0),
            speed_horizontal: flight.live?.speed_horizontal !== undefined ? flight.live.speed_horizontal : (flight.speed || 0)
        }
      };
    });

    return NextResponse.json({
      status: 'success',
      data: mappedFlights
    });

  } catch (error: unknown) {
    console.error('Error fetching flight data with SDK:', error);
    // The SDK might throw specific errors for 401/403, which we can handle here.
    return NextResponse.json({
      status: 'error',
      data: [{
          flight_status: 'error',
          airline: { name: 'Fetch Error' },
          flight: { iata: flightNumber },
          departure: { airport: `SDK Error: ${error instanceof Error ? error.message : 'Check Server Logs'}. This might be due to an invalid or expired API key.`, iata: 'ERR', timezone: 'UTC', scheduled: new Date().toISOString() },
          arrival: { airport: 'N/A', iata: 'ERR', timezone: 'UTC', scheduled: new Date().toISOString() }
      }]
    });
  }
}
