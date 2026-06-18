"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Plane, ArrowRight, Map, ExternalLink, Globe } from "lucide-react";
import { useTracking } from "@/hooks/useTracking";

function RouteSearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { trackEvent } = useTracking();
  const origin = searchParams.get("origin");
  const destination = searchParams.get("destination");
  
  const [flights, setFlights] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingLinks, setBookingLinks] = useState<{name: string, url: string}[]>([]);
  const [trackingId, setTrackingId] = useState<string>("");

  useEffect(() => {
    if (!origin || !destination) return;
    
    // Fetch Flights
    fetch(`/api/flight?origin=${origin}&destination=${destination}`)
      .then(res => {
        if (!res.ok && res.status !== 404) {
          return res.json().catch(() => ({})).then(body => {
            throw new Error(body.message || `Server error (${res.status})`);
          });
        }
        return res.json();
      })
      .then(data => {
        if (data.status === 'success') {
          setFlights(data.data || []);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Flight fetch error:', err);
        setError(err instanceof Error ? err.message : 'Failed to load flights');
        setLoading(false);
      });

    // Fetch Booking Links (via RapidAPI mock)
    const today = new Date().toISOString().split('T')[0];
    fetch('/api/booking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ origin, destination, date: today })
    })
      .then(res => {
        if (!res.ok) throw new Error(`Booking API error: ${res.status}`);
        return res.json();
      })
      .then(data => {
        if (data.status === 'success') {
          setBookingLinks(data?.data?.links || []);
          setTrackingId(data?.data?.trackingId || "");
        }
      })
      .catch((err) => console.error('Booking links fetch error:', err));

  }, [origin, destination]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-center px-4">
        <h2 className="text-2xl font-bold mb-2 text-gray-800">Error Loading Flights</h2>
        <p className="text-gray-500 max-w-md mb-6">{error}</p>
        <button
          onClick={() => router.push('/')}
          className="bg-indigo-600 text-white font-semibold px-6 py-3 rounded-lg hover:bg-indigo-700 transition-colors"
        >
          Back to Search
        </button>
      </div>
    );
  }

  const commonHubs = ["DXB (Dubai)", "LHR (London)", "FRA (Frankfurt)", "CDG (Paris)", "IST (Istanbul)", "DOH (Doha)"];

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 text-black">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8 bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-4xl font-black flex items-center gap-4 text-gray-900 tracking-tight">
                {origin?.toUpperCase()} <ArrowRight className="h-8 w-8 text-indigo-500" /> {destination?.toUpperCase()}
              </h1>
              <p className="text-gray-500 mt-2 font-medium">Found {flights.length} active/scheduled direct flights.</p>
            </div>
            
            {/* Booking Links Section */}
            <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto mt-4 md:mt-0">
              {bookingLinks.map((link) => (
                <a key={link.name} href={link.url} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('OUTBOUND_LINK_CLICK', { platform: link.name, location: 'header_booking_links' })} className="flex items-center justify-center gap-2 bg-indigo-50 text-indigo-700 px-4 py-2 rounded-lg font-bold hover:bg-indigo-100 transition-colors text-sm">
                  <Globe className="h-4 w-4" /> Book on {link.name}
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* AdBanner temporarily removed to prevent Safari Tracking Protection crashes */}

        <div className="space-y-4 mt-6">
          {flights.map((flight, idx) => (
            <div 
              key={idx} 
              onClick={() => router.push(`/flight/${flight.flight.iata}`)}
              className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 hover:shadow-lg hover:border-indigo-400 transition-all cursor-pointer flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-1.5 h-full bg-indigo-500"></div>
              <div className="flex items-center gap-6 pl-2">
                <div className="bg-indigo-50 p-4 rounded-full">
                  <Plane className="h-6 w-6 text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-gray-900">{flight.airline.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="bg-gray-100 text-gray-700 text-xs font-bold px-2 py-1 rounded">
                      {flight.flight.iata}
                    </span>
                    <p className="text-sm font-medium text-gray-500">
                      Aircraft: {flight.aircraft?.iata || 'Unknown'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Booking Buttons inside flight card */}
              <div className="flex flex-col sm:items-end gap-2 w-full sm:w-auto">
                <span className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-center
                  ${flight.flight_status === 'en-route' || flight.flight_status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}
                `}>
                  {flight.flight_status.replace('-', ' ')}
                </span>
                <p className="text-sm text-gray-500 font-medium text-center sm:text-right">
                  Departs: {new Date(flight.departure.scheduled).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
                
                {/* Book via Partners */}
                <div className="flex flex-col sm:flex-row gap-2 mt-2 justify-center sm:justify-end">
                  {bookingLinks.map((link) => (
                    <a key={link.name} href={link.url} target="_blank" rel="noopener noreferrer" onClick={(e) => { e.stopPropagation(); trackEvent('OUTBOUND_LINK_CLICK', { platform: link.name, airline: flight.airline.name }); }} className="text-indigo-600 text-xs font-bold hover:underline flex items-center gap-1">
                      Book on {link.name} <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          ))}

          {flights.length === 0 && (
             <div className="text-center py-16 px-4 bg-white rounded-2xl border border-gray-200 shadow-sm mt-8 relative overflow-hidden">
               <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 relative z-10">
                 <Map className="h-10 w-10 text-gray-400" />
               </div>
               
               {/* Decorative background dashed line for connections */}
               <div className="absolute top-24 left-1/4 right-1/4 h-1 border-t-2 border-dashed border-gray-200 z-0"></div>

               <h3 className="text-3xl font-black text-gray-900 mb-3 relative z-10">No Direct Flights Found</h3>
               <p className="text-gray-500 max-w-lg mx-auto leading-relaxed relative z-10">
                 There are no active or scheduled direct flights between <strong className="text-gray-900 bg-gray-100 px-1 rounded">{origin?.toUpperCase()}</strong> and <strong className="text-gray-900 bg-gray-100 px-1 rounded">{destination?.toUpperCase()}</strong> at this time.
               </p>
               
               <div className="mt-10 max-w-2xl mx-auto bg-gray-50 p-6 rounded-xl border border-gray-200 relative z-10">
                  <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center justify-center gap-2">
                    <Plane className="h-5 w-5 text-indigo-500" /> Suggested Connecting Hubs
                  </h4>
                  <p className="text-sm text-gray-500 mb-4">Try searching for a flight to one of these major international hubs first, then connect to {destination?.toUpperCase()}:</p>
                  
                  <div className="flex flex-wrap justify-center gap-2">
                    {commonHubs.map(hub => (
                      <button 
                        key={hub}
                        onClick={() => router.push(`/route?origin=${origin}&destination=${hub.substring(0,3)}`)}
                        className="bg-white border border-gray-300 text-gray-700 hover:border-indigo-500 hover:text-indigo-600 px-4 py-2 rounded-lg text-sm font-bold transition-all shadow-sm"
                      >
                        {hub}
                      </button>
                    ))}
                  </div>
               </div>

               <div className="mt-10 flex flex-col sm:flex-row justify-center gap-4 relative z-10">
                 <button 
                   onClick={() => router.push('/')}
                   className="bg-gray-100 text-gray-700 font-bold px-6 py-3 rounded-xl hover:bg-gray-200 transition-colors"
                 >
                   Search New Route
                 </button>
                 {bookingLinks.length > 0 && (
                   <a 
                     href={bookingLinks[0]?.url} target="_blank" rel="noopener noreferrer"
                     onClick={() => trackEvent('OUTBOUND_LINK_CLICK', { platform: bookingLinks[0]?.name, location: 'no_flights_fallback' })}
                     className="bg-indigo-600 text-white font-bold px-6 py-3 rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
                   >
                     <Globe className="h-5 w-5" /> Explore Connections on {bookingLinks[0]?.name}
                   </a>
                 )}
               </div>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function RouteSearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    }>
      <RouteSearchContent />
    </Suspense>
  );
}
