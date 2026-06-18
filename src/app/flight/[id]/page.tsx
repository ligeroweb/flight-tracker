"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Plane, MapPin, Share2, Bell, Clock, CloudRain, Sun, Compass, Navigation } from "lucide-react";
import { format } from "date-fns";
import { useTracking } from "@/hooks/useTracking";
import AdBanner from "@/components/AdBanner";

export default function FlightStatusPage() {
  const params = useParams();
  const id = params.id as string;
  const { trackEvent } = useTracking();
  
  const [flightData, setFlightData] = useState<any>(null);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [wikiData, setWikiData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showSubscribe, setShowSubscribe] = useState(false);

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localTimes, setLocalTimes] = useState({ dep: "", arr: "" });
  const [error, setError] = useState<string | null>(null);
  const [weatherError, setWeatherError] = useState(false);
  const [wikiError, setWikiError] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flightId: id, email, phone })
      });
      if (res.ok) {
        alert('Subscribed successfully to flight updates!');
        setShowSubscribe(false);
      } else {
        alert('Failed to subscribe.');
      }
    } catch (err) {
      alert('Error: ' + err);
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const fetchFlightData = async () => {
      try {
        const res = await fetch(`/api/flight?flight=${id}`);
        if (!res.ok) {
          if (res.status === 404) {
            setFlightData({ flight_status: 'not_found' });
          } else {
            const body = await res.json().catch(() => ({}));
            setError(body.message || `Server error (${res.status})`);
            setFlightData({ flight_status: 'error' });
          }
          setLoading(false);
          return;
        }

        const data = await res.json();
        if (data.status === 'success' && data.data?.length > 0) {
          const flight = data.data[0];
          setFlightData(flight);

          // Fetch weather using IATA code
          if (flight.arrival?.iata) {
            fetch(`https://wttr.in/${flight.arrival.iata}?format=j1`)
              .then(wRes => {
                if (!wRes.ok) throw new Error(`Weather API returned ${wRes.status}`);
                return wRes.json();
              })
              .then(wData => {
                if (wData?.current_condition?.[0]) {
                  setWeatherData(wData.current_condition[0]);
                } else {
                  setWeatherError(true);
                }
              })
              .catch((err) => {
                console.error('Weather fetch error:', err);
                setWeatherError(true);
              });
          }

          // Fetch Wikipedia intro for the city based on timezone or airport
          if (flight.arrival?.timezone && typeof flight.arrival.timezone === 'string') {
            const cityName = flight.arrival.timezone.split('/').pop()?.replace('_', ' ') || '';
            fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${cityName}`)
              .then(wRes => {
                if (!wRes.ok) throw new Error(`Wikipedia API returned ${wRes.status}`);
                return wRes.json();
              })
              .then(wData => setWikiData(wData))
              .catch((err) => {
                console.error('Wikipedia fetch error:', err);
                setWikiError(true);
              });
          }
        } else {
          setFlightData({ flight_status: 'not_found' });
        }
      } catch (err) {
        console.error('Flight data fetch error:', err);
        setError(err instanceof Error ? err.message : 'Failed to load flight data');
        setFlightData({ flight_status: 'error' });
      } finally {
        setLoading(false);
      }
    };

    fetchFlightData();
  }, [id]);

  useEffect(() => {
    // Update local times every minute
    if (flightData && flightData.departure && flightData.arrival) {
      const updateTimes = () => {
        try {
          const depTime = new Intl.DateTimeFormat('en-US', {
            timeZone: flightData.departure.timezone || 'UTC',
            hour: 'numeric', minute: 'numeric', hour12: true
          }).format(new Date());
          
          const arrTime = new Intl.DateTimeFormat('en-US', {
            timeZone: flightData.arrival.timezone || 'UTC',
            hour: 'numeric', minute: 'numeric', hour12: true
          }).format(new Date());

          setLocalTimes({ dep: depTime, arr: arrTime });
        } catch (e) {
          console.error("Timezone error", e);
        }
      };
      updateTimes();
      const interval = setInterval(updateTimes, 60000);
      return () => clearInterval(interval);
    }
  }, [flightData]);

  const handleShare = async () => {
    const shareData = {
      title: `Flight ${id} Status`,
      text: `Track flight ${id} in real-time!`,
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        alert('Link copied to clipboard!');
      }
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!flightData || flightData.flight_status === 'error') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-center px-4">
        <h2 className="text-2xl font-bold mb-2 text-gray-800">Error Fetching Flight Data</h2>
        <p className="text-gray-500 max-w-md">
          {error || "We couldn't retrieve live information for this flight. This might be due to a configuration issue with the flight data provider."}
        </p>
      </div>
    );
  }

  if (flightData.flight_status === 'not_found') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-center px-4">
        <h2 className="text-2xl font-bold mb-2 text-gray-800">Flight Not Found</h2>
        <p className="text-gray-500 max-w-md">We couldn't find active data for flight {id}. The flight may not be operating today, or the flight number is incorrect.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 text-black">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-3xl font-bold text-gray-900">{flightData.airline.name || 'Unknown Airline'}</h1>
              <span className="px-3 py-1 bg-indigo-100 text-indigo-800 text-sm font-semibold rounded-full">
                {flightData.flight.iata || id}
              </span>
            </div>
            <p className="text-gray-500 capitalize">{flightData.flight_status ? flightData.flight_status.replace('-', ' ') : 'Scheduled'}</p>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <button onClick={() => setShowSubscribe(true)} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-indigo-50 text-indigo-700 px-4 py-2 rounded-lg font-medium hover:bg-indigo-100 transition-colors">
              <Bell className="h-4 w-4" />
              Alerts
            </button>
            <button onClick={handleShare} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-200 transition-colors">
              <Share2 className="h-4 w-4" />
              Share
            </button>
          </div>
        </div>

        {/* Interactive Tracker Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          <div className="relative flex items-center justify-between mb-10 mt-4">
            <div className="absolute left-0 right-0 top-1/2 h-1.5 bg-gray-100 -z-10 rounded-full transform -translate-y-1/2"></div>
            
            {/* Progress Bar (Dynamic width based on status) */}
            <div className={`absolute left-0 top-1/2 h-1.5 bg-indigo-500 -z-10 rounded-full transform -translate-y-1/2 transition-all duration-1000 ${flightData.flight_status === 'landed' ? 'w-full' : 'w-1/2'}`}></div>
            
            <div className="bg-white p-3 rounded-full border-4 border-indigo-500 z-10 shadow-sm">
              <MapPin className="h-6 w-6 text-indigo-600" />
            </div>
            {flightData.flight_status !== 'landed' && (
              <div className="bg-indigo-500 p-3 rounded-full shadow-xl z-10 animate-bounce">
                <Plane className="h-6 w-6 text-white transform rotate-90" />
              </div>
            )}
            <div className={`bg-white p-3 rounded-full border-4 z-10 shadow-sm ${flightData.flight_status === 'landed' ? 'border-indigo-500' : 'border-gray-200'}`}>
              <MapPin className={`h-6 w-6 ${flightData.flight_status === 'landed' ? 'text-indigo-600' : 'text-gray-400'}`} />
            </div>
          </div>

          <div className="flex justify-between items-start">
            {/* Departure Info */}
            <div className="w-1/3">
              <h3 className="text-4xl font-black text-gray-900 tracking-tight">{flightData.departure.iata}</h3>
              <p className="text-gray-500 text-sm mt-1 font-medium">{flightData.departure.airport || 'Origin Airport'}</p>
              
              <div className="mt-6 bg-gray-50 p-4 rounded-xl border border-gray-100">
                <div className="flex items-center gap-2 text-indigo-600 font-semibold mb-2">
                  <Clock className="h-4 w-4" /> Local Time: {localTimes.dep || '--:--'}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Terminal</p>
                    <p className="text-lg font-bold text-gray-900">{flightData.departure.terminal || 'TBD'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Gate</p>
                    <p className="text-lg font-bold text-gray-900">{flightData.departure.gate || 'TBD'}</p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Scheduled Departure</p>
                  <p className="text-md font-medium text-gray-800">
                    {flightData.departure.scheduled ? format(new Date(flightData.departure.scheduled), 'MMM d, h:mm a') : 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            {/* Live Status Info */}
            <div className="w-1/3 px-4 flex flex-col items-center text-center mt-2">
              <div className="bg-indigo-50 text-indigo-700 px-4 py-1.5 rounded-full text-sm font-bold tracking-wide uppercase shadow-sm">
                {flightData.flight_status}
              </div>
              {flightData.live && flightData.flight_status !== 'landed' && (
                <div className="mt-6 space-y-2 text-sm text-gray-600 bg-white border border-gray-100 shadow-sm rounded-lg p-3 w-full">
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-1"><Navigation className="h-3 w-3"/> Altitude</span>
                    <span className="font-mono font-medium">{Math.round(flightData.live.altitude)} ft</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-1"><Compass className="h-3 w-3"/> Speed</span>
                    <span className="font-mono font-medium">{Math.round(flightData.live.speed_horizontal)} km/h</span>
                  </div>
                </div>
              )}
            </div>

            {/* Arrival Info */}
            <div className="w-1/3 text-right">
              <h3 className="text-4xl font-black text-gray-900 tracking-tight">{flightData.arrival.iata}</h3>
              <p className="text-gray-500 text-sm mt-1 font-medium">{flightData.arrival.airport || 'Destination Airport'}</p>
              
              <div className="mt-6 bg-gray-50 p-4 rounded-xl border border-gray-100 text-left inline-block w-full">
                <div className="flex items-center gap-2 text-indigo-600 font-semibold mb-2">
                  <Clock className="h-4 w-4" /> Local Time: {localTimes.arr || '--:--'}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Terminal</p>
                    <p className="text-lg font-bold text-gray-900">{flightData.arrival.terminal || 'TBD'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Gate</p>
                    <p className="text-lg font-bold text-gray-900">{flightData.arrival.gate || 'TBD'}</p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Scheduled Arrival</p>
                  <p className="text-md font-medium text-gray-800">
                    {flightData.arrival.scheduled ? format(new Date(flightData.arrival.scheduled), 'MMM d, h:mm a') : 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <AdBanner dataAdSlot="3899993468" />

        {/* Destination Insights Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Weather Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Sun className="h-5 w-5 text-yellow-500" /> Current Weather at Destination
            </h3>
            {weatherData ? (
              <div className="flex items-center gap-6">
                <div className="text-5xl font-black text-gray-800">{weatherData.temp_C}°C</div>
                <div className="space-y-1">
                  <p className="text-lg font-medium text-gray-700">{weatherData.weatherDesc[0].value}</p>
                  <p className="text-sm text-gray-500">Feels like {weatherData.FeelsLikeC}°C</p>
                  <p className="text-sm text-gray-500">Humidity: {weatherData.humidity}%</p>
                </div>
              </div>
            ) : weatherError ? (
              <p className="text-sm text-gray-500 italic">Weather data is temporarily unavailable.</p>
            ) : (
              <div className="animate-pulse flex space-x-4">
                <div className="rounded-full bg-gray-200 h-12 w-12"></div>
                <div className="flex-1 space-y-4 py-1">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            )}
          </div>

          {/* Things to Do Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-red-500" /> About the Destination
            </h3>
            {wikiData && wikiData.type !== 'https://mediawiki.org/wiki/HyperSwitch/errors/not_found' ? (
              <div>
                <p className="text-sm text-gray-600 line-clamp-4 mb-3 leading-relaxed">
                  {wikiData.extract}
                </p>
                <a href={wikiData.content_urls?.desktop?.page} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('OUTBOUND_LINK_CLICK', { platform: 'Wikipedia', flightId: id })} className="text-indigo-600 text-sm font-semibold hover:underline">
                  Read more on Wikipedia →
                </a>
              </div>
            ) : wikiData ? (
               <p className="text-sm text-gray-500 italic">No summary available for this city.</p>
            ) : wikiError ? (
               <p className="text-sm text-gray-500 italic">Destination info is temporarily unavailable.</p>
            ) : (
              <div className="animate-pulse space-y-3">
                <div className="h-3 bg-gray-200 rounded w-full"></div>
                <div className="h-3 bg-gray-200 rounded w-full"></div>
                <div className="h-3 bg-gray-200 rounded w-3/4"></div>
              </div>
            )}
          </div>
        </div>

        {/* Subscribe Modal (Unchanged) */}
        {showSubscribe && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative">
              <h3 className="text-xl font-bold mb-4">Get Flight Updates</h3>
              <p className="text-sm text-gray-500 mb-4">Receive SMS or Email notifications for delays, gate changes, and landing times.</p>
              <form className="space-y-4" onSubmit={handleSubscribe}>
                <div>
                  <label className="block text-sm font-medium mb-1">Email</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full border rounded-md py-2 px-3 text-black" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Phone Number (SMS)</label>
                  <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 (555) 000-0000" className="w-full border rounded-md py-2 px-3 text-black" />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowSubscribe(false)} className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 font-medium">Cancel</button>
                  <button type="submit" disabled={isSubmitting} className="flex-1 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 font-medium disabled:opacity-50">
                    {isSubmitting ? 'Subscribing...' : 'Subscribe'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
