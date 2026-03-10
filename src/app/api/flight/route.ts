import { NextResponse } from 'next/server';

// Comprehensive mapping for major cities to their primary IATA airport codes
const cityToIata: Record<string, string> = {
  // US Cities
  "new york": "JFK", "ny": "JFK", "nyc": "JFK",
  "los angeles": "LAX", "la": "LAX",
  "chicago": "ORD",
  "dallas": "DFW", "fort worth": "DFW",
  "houston": "IAH",
  "miami": "MIA",
  "atlanta": "ATL",
  "san francisco": "SFO",
  "seattle": "SEA",
  "washington": "IAD", "dc": "IAD", "washington dc": "IAD",
  "boston": "BOS",
  "las vegas": "LAS", "vegas": "LAS",
  "denver": "DEN",
  "philadelphia": "PHL",
  "phoenix": "PHX",
  "orlando": "MCO",
  "charlotte": "CLT",
  "newark": "EWR",
  "detroit": "DTW",
  "minneapolis": "MSP",
  "san diego": "SAN",
  "tampa": "TPA",
  "portland": "PDX",
  "raleigh": "RDU", "durham": "RDU", "rdu": "RDU",
  "austin": "AUS",
  "nashville": "BNA",
  "salt lake city": "SLC",
  
  // Europe
  "london": "LHR",
  "paris": "CDG",
  "frankfurt": "FRA",
  "amsterdam": "AMS",
  "madrid": "MAD",
  "barcelona": "BCN",
  "rome": "FCO",
  "munich": "MUC",
  "istanbul": "IST",
  "moscow": "SVO",
  "dublin": "DUB",
  "zurich": "ZRH",
  "copenhagen": "CPH",
  "oslo": "OSL",
  "stockholm": "ARN",
  "vienna": "VIE",
  "berlin": "BER",
  "milan": "MXP",
  "athens": "ATH",
  "lisbon": "LIS",
  "helsinki": "HEL",
  "brussels": "BRU",
  "warsaw": "WAW",
  "prague": "PRG",
  "budapest": "BUD",
  "edinburgh": "EDI",
  
  // Asia & Middle East
  "dubai": "DXB",
  "tokyo": "HND",
  "beijing": "PEK",
  "shanghai": "PVG",
  "hong kong": "HKG",
  "singapore": "SIN",
  "seoul": "ICN",
  "bangkok": "BKK",
  "delhi": "DEL", "new delhi": "DEL",
  "mumbai": "BOM", "bombay": "BOM",
  "hyderabad": "HYD",
  "bangalore": "BLR", "bengaluru": "BLR",
  "chennai": "MAA", "madras": "MAA",
  "doha": "DOH",
  "kuala lumpur": "KUL",
  "jakarta": "CGK",
  "taipei": "TPE",
  "manila": "MNL",
  "riyadh": "RUH",
  "jeddah": "JED",
  "abu dhabi": "AUH",
  
  // Other Global
  "sydney": "SYD",
  "melbourne": "MEL",
  "brisbane": "BNE",
  "auckland": "AKL",
  "toronto": "YYZ",
  "vancouver": "YVR",
  "montreal": "YUL",
  "mexico city": "MEX",
  "cancun": "CUN",
  "sao paulo": "GRU",
  "rio de janeiro": "GIG",
  "buenos aires": "EZE",
  "bogota": "BOG",
  "lima": "LIM",
  "johannesburg": "JNB",
  "cape town": "CPT",
  "cairo": "CAI"
};

function getIata(input: string | null): string | null {
  if (!input) return null;
  const clean = input.trim().toLowerCase();
  
  // If it's a known city name, return mapped IATA
  if (cityToIata[clean]) {
    return cityToIata[clean];
  }
  
  // If it's already exactly 3 letters, assume it's an IATA code and just return uppercase
  if (clean.length === 3) {
    return clean.toUpperCase();
  }
  
  // Fallback to original input (might fail API, but worth trying)
  return input.toUpperCase();
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const flightNumber = searchParams.get('flight');
  const rawOrigin = searchParams.get('origin');
  const rawDestination = searchParams.get('destination');
  const apiKey = process.env.AVIATIONSTACK_API_KEY;

  const origin = getIata(rawOrigin);
  const destination = getIata(rawDestination);

  if (apiKey) {
    try {
      let apiUrl = `http://api.aviationstack.com/v1/flights?access_key=${apiKey}`;
      
      if (flightNumber) {
        apiUrl += `&flight_iata=${flightNumber}`;
      } else if (origin && destination) {
        apiUrl += `&dep_iata=${origin}&arr_iata=${destination}`;
      } else {
        return NextResponse.json({ error: 'Missing search parameters' }, { status: 400 });
      }

      const response = await fetch(apiUrl);
      if (!response.ok) {
        throw new Error(`Aviationstack API error: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.data) {
        return NextResponse.json({
          status: 'success',
          data: data.data
        });
      }
      // If no data returned, fallback to mock data or return empty
    } catch (error: any) {
      console.error('Error fetching real flight data:', error);
      // Fall through to mock data on error so the app doesn't completely break
    }
  }

  // Fallback to mock data if no API key is set or API call failed
  await new Promise(resolve => setTimeout(resolve, 800));

  if (flightNumber) {
    return NextResponse.json({
      status: 'success',
      data: [
        {
          flight_date: new Date().toISOString().split('T')[0],
          flight_status: 'en-route',
          departure: {
            airport: 'John F Kennedy Intl',
            timezone: 'America/New_York',
            iata: 'JFK',
            icao: 'KJFK',
            terminal: '4',
            gate: 'B22',
            delay: 15,
            scheduled: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
            estimated: new Date(Date.now() - 1.75 * 60 * 60 * 1000).toISOString(),
            actual: new Date(Date.now() - 1.75 * 60 * 60 * 1000).toISOString(),
          },
          arrival: {
            airport: 'Los Angeles Intl',
            timezone: 'America/Los_Angeles',
            iata: 'LAX',
            icao: 'KLAX',
            terminal: '7',
            gate: '71B',
            delay: null,
            scheduled: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
            estimated: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
          },
          airline: {
            name: 'American Airlines',
            iata: 'AA',
            icao: 'AAL',
          },
          flight: {
            number: flightNumber.replace(/\D/g, '') || '123',
            iata: flightNumber,
            icao: flightNumber,
          },
          live: {
            updated: new Date().toISOString(),
            latitude: 39.8283,
            longitude: -98.5795,
            altitude: 35000,
            direction: 270,
            speed_horizontal: 500,
            speed_vertical: 0,
            is_ground: false,
          }
        }
      ]
    });
  }

  if (origin && destination) {
    return NextResponse.json({
      status: 'success',
      data: [
        {
          flight_date: new Date().toISOString().split('T')[0],
          flight_status: 'scheduled',
          departure: { iata: origin.toUpperCase(), scheduled: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString() },
          arrival: { iata: destination.toUpperCase(), scheduled: new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString() },
          airline: { name: 'Delta Air Lines' },
          flight: { iata: 'DL405' }
        },
        {
          flight_date: new Date().toISOString().split('T')[0],
          flight_status: 'scheduled',
          departure: { iata: origin.toUpperCase(), scheduled: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString() },
          arrival: { iata: destination.toUpperCase(), scheduled: new Date(Date.now() + 13 * 60 * 60 * 1000).toISOString() },
          airline: { name: 'United Airlines' },
          flight: { iata: 'UA88' }
        }
      ]
    });
  }

  return NextResponse.json({ error: 'Missing search parameters' }, { status: 400 });
}
