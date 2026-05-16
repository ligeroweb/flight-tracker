"use client";

import { useState } from "react";
import { Search, MapPin, Plane } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTracking } from "@/hooks/useTracking";

// Popular cities and airports for the autocomplete suggestions
const POPULAR_LOCATIONS = [
  "New York (JFK)", "Los Angeles (LAX)", "Chicago (ORD)", "Dallas (DFW)", "Houston (IAH)",
  "Miami (MIA)", "Atlanta (ATL)", "San Francisco (SFO)", "Seattle (SEA)", "Washington DC (IAD)",
  "Boston (BOS)", "Las Vegas (LAS)", "Denver (DEN)", "Philadelphia (PHL)", "Orlando (MCO)",
  "London (LHR)", "Paris (CDG)", "Frankfurt (FRA)", "Amsterdam (AMS)", "Madrid (MAD)",
  "Rome (FCO)", "Istanbul (IST)", "Dubai (DXB)", "Tokyo (HND)", "Beijing (PEK)",
  "Hong Kong (HKG)", "Singapore (SIN)", "Seoul (ICN)", "Bangkok (BKK)", "Delhi (DEL)",
  "Mumbai (BOM)", "Hyderabad (HYD)", "Bangalore (BLR)", "Doha (DOH)", "Sydney (SYD)",
  "Toronto (YYZ)", "Mexico City (MEX)", "Sao Paulo (GRU)", "Cairo (CAI)"
];

const POPULAR_FLIGHTS = [
  "AA123 (American Airlines)", "DL405 (Delta)", "UA88 (United)", "BA12 (British Airways)",
  "QR710 (Qatar Airways)", "EK201 (Emirates)", "AF65 (Air France)", "LH400 (Lufthansa)",
  "SQ22 (Singapore Airlines)", "NH111 (ANA)"
];

export default function Home() {
  const router = useRouter();
  const { trackEvent } = useTracking();
  const [activeTab, setActiveTab] = useState<"flightNumber" | "route">("flightNumber");
  const [flightNumber, setFlightNumber] = useState("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === "flightNumber" && flightNumber) {
      // Clean up the string if they selected from datalist (e.g. "AA123 (American Airlines)" -> "AA123")
      // Also handle cases where user manually types "LH 9411" -> "LH9411"
      const cleanFlight = flightNumber.includes('(') 
        ? flightNumber.split(" ")[0] 
        : flightNumber.replace(/\s+/g, '');
      trackEvent('FLIGHT_SEARCH', { type: 'flightNumber', flight: cleanFlight });
      router.push(`/flight/${cleanFlight}`);
    } else if (activeTab === "route" && origin && destination) {
      // Extract just the city or code if they used datalist format "City (CODE)"
      const cleanOrigin = origin.includes('(') ? origin.split('(')[1].replace(')', '').trim() : origin.trim();
      const cleanDestination = destination.includes('(') ? destination.split('(')[1].replace(')', '').trim() : destination.trim();
      trackEvent('FLIGHT_SEARCH', { type: 'route', origin: cleanOrigin, destination: cleanDestination });
      
      const params = new URLSearchParams({
        origin: cleanOrigin,
        destination: cleanDestination
      });
      router.push(`/route?${params.toString()}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center pt-20 px-4">
      {/* Datalists for Autocomplete */}
      <datalist id="flight-suggestions">
        {POPULAR_FLIGHTS.map((flight) => (
          <option key={flight} value={flight} />
        ))}
      </datalist>

      <datalist id="location-suggestions">
        {POPULAR_LOCATIONS.map((loc) => (
          <option key={loc} value={loc} />
        ))}
      </datalist>

      <div className="w-full max-w-4xl space-y-8 text-center">
        <h1 className="text-5xl font-extrabold text-gray-900 tracking-tight">
          Track Any Flight in <span className="text-indigo-600">Real-Time</span>
        </h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          Get live status updates, gate information, and shareable links for any flight worldwide.
        </p>

        <div className="bg-white rounded-2xl shadow-xl overflow-hidden mt-10">
          <div className="flex border-b border-gray-200">
            <button
            type="button"
              onClick={() => setActiveTab("flightNumber")}
              className={`flex-1 py-4 text-sm font-semibold text-center transition-colors ${
                activeTab === "flightNumber"
                  ? "bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              }`}
            >
              Flight Number
            </button>
            <button
            type="button"
              onClick={() => setActiveTab("route")}
              className={`flex-1 py-4 text-sm font-semibold text-center transition-colors ${
                activeTab === "route"
                  ? "bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              }`}
            >
              Route
            </button>
          </div>

          <div className="p-8">
            <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4 items-end">
              {activeTab === "flightNumber" ? (
                <div className="w-full">
                  <label htmlFor="flightNumber" className="block text-sm font-medium text-gray-700 text-left mb-1">
                    Flight Number
                  </label>
                  <div className="relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Plane className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      id="flightNumber"
                      list="flight-suggestions"
                      className="focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-10 sm:text-lg border-gray-300 rounded-md py-3 text-black px-2 border"
                      placeholder="e.g. AA123"
                      value={flightNumber}
                      onChange={(e) => setFlightNumber(e.target.value)}
                      required
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="w-full md:w-5/12">
                    <label htmlFor="origin" className="block text-sm font-medium text-gray-700 text-left mb-1">
                      Origin City/Airport
                    </label>
                    <div className="relative rounded-md shadow-sm">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <MapPin className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        type="text"
                        id="origin"
                        list="location-suggestions"
                        className="focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-10 sm:text-lg border-gray-300 rounded-md py-3 text-black px-2 border"
                        placeholder="e.g. JFK or New York"
                        value={origin}
                        onChange={(e) => setOrigin(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="hidden md:flex items-center justify-center w-2/12 pb-3">
                    <Plane className="h-6 w-6 text-gray-400" />
                  </div>
                  <div className="w-full md:w-5/12">
                    <label htmlFor="destination" className="block text-sm font-medium text-gray-700 text-left mb-1">
                      Destination City/Airport
                    </label>
                    <div className="relative rounded-md shadow-sm">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <MapPin className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        type="text"
                        id="destination"
                        list="location-suggestions"
                        className="focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-10 sm:text-lg border-gray-300 rounded-md py-3 text-black px-2 border"
                        placeholder="e.g. LAX or Los Angeles"
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </>
              )}
              <button
                type="submit"
                className="w-full md:w-auto mt-4 md:mt-0 bg-indigo-600 text-white font-semibold py-3 px-8 rounded-md hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
              >
                <Search className="h-5 w-5" />
                Search
              </button>
            </form>
          </div>
        </div>

        <div className="mt-8">
          {/* AdBanner temporarily removed to prevent Safari Tracking Protection crashes */}
        </div>
      </div>
    </div>
  );
}
