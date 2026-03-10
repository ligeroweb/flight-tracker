import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import fs from 'fs/promises';
import path from 'path';

export async function POST(request: Request) {
  try {
    const { origin, destination, date } = await request.json();
    
    if (!origin || !destination) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    // Generate unique OT tracking ID
    const trackingId = `OT-${randomUUID()}`;

    // Log to billing-logs.json
    const logEntry = {
      trackingId,
      timestamp: new Date().toISOString(),
      search: { origin, destination, date },
    };
    
    const logFilePath = path.join(process.cwd(), 'billing-logs.json');
    await fs.appendFile(logFilePath, JSON.stringify(logEntry) + '\n');

    // Simulate RapidAPI payload structure
    // In a true RapidAPI integration, you would use axios/fetch here with your x-rapidapi-key
    // and pass the trackingId in the headers or payload as required by the specific API.
    const [year, month, day] = date.split('-');
    const expediaDate = `${month}/${day}/${year}`;
    
    const leg1 = encodeURIComponent(`from:${origin},to:${destination},departure:${expediaDate}TANYT`);
    const passengers = encodeURIComponent('adults:1,children:0');
    const expediaUrl = `https://www.expedia.com/Flights-Search?trip=oneway&leg1=${leg1}&passengers=${passengers}&mode=search&ref=${trackingId}`;
    const bookingUrl = `https://flights.booking.com/flights/${origin}.AIRPORT-${destination}.AIRPORT/?type=ONEWAY&adults=1&cabinClass=ECONOMY&fromDate=${date}&from=${origin}&to=${destination}`;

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