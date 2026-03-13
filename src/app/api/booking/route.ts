import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { origin, destination, date } = await request.json();
    
    if (!origin || !destination) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    // Default to today's date if date is not provided or is invalid
    const flightDate = (typeof date === 'string' && date.includes('-')) 
      ? date 
      : new Date().toISOString().split('T')[0];

    // Generate unique OT tracking ID using native Web Crypto API
    const trackingId = `OT-${crypto.randomUUID()}`;

    // Log tracking data to server console (Vercel logs)
    const logEntry = {
      trackingId,
      timestamp: new Date().toISOString(),
      search: { origin, destination, date: flightDate },
    };
    console.log('[BOOKING LOG]', JSON.stringify(logEntry));

    // Simulate RapidAPI payload structure
    const [year, month, day] = flightDate.split('-');
    const expediaDate = `${month}/${day}/${year}`;
    
    const leg1 = encodeURIComponent(`from:${origin},to:${destination},departure:${expediaDate}TANYT`);
    const passengers = encodeURIComponent('adults:1,children:0');
    const expediaUrl = `https://www.expedia.com/Flights-Search?trip=oneway&leg1=${leg1}&passengers=${passengers}&mode=search&ref=${trackingId}`;
    const bookingUrl = `https://flights.booking.com/flights/${origin}.AIRPORT-${destination}.AIRPORT/?type=ONEWAY&adults=1&cabinClass=ECONOMY&fromDate=${flightDate}&from=${origin}&to=${destination}`;

    return NextResponse.json({
      status: 'success',
      data: {
        trackingId,
        links: [
          { name: 'Booking.com', url: bookingUrl },
          { name: 'Expedia.com', url: expediaUrl }
        ]
      }
    });

  } catch (error) {
    console.error('Booking API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
