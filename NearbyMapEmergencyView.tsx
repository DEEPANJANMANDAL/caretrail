import React, { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  PhoneCall,
  Navigation,
  Siren,
  ShieldAlert,
  Search,
  Star,
  ExternalLink,
  Building2
} from 'lucide-react';
import { useScrollReveal } from '../utils/helpers.ts';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { LangCode, PatientContext } from '../types.ts';

interface NearbyMapEmergencyViewProps {
  patient: PatientContext['patient'];
  lang: LangCode;
  t: TranslationBundle;
  onToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

interface DiscoveredFacility {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating?: number | null;
  userRatingCount?: number | null;
  phone?: string | null;
  isOpen?: boolean | null;
  mapsUri?: string | null;
  category: string;
}

const CITY_PRESETS: Array<{ label: string; center: { lat: number; lng: number } }> = [
  { label: 'Kolkata', center: { lat: 22.5726, lng: 88.3639 } },
  { label: 'Delhi NCR', center: { lat: 28.6139, lng: 77.209 } },
  { label: 'Mumbai', center: { lat: 19.076, lng: 72.8777 } },
  { label: 'Bengaluru', center: { lat: 12.9716, lng: 77.5946 } },
  { label: 'Chennai', center: { lat: 13.0827, lng: 80.2707 } },
  { label: 'Hyderabad', center: { lat: 17.385, lng: 78.4867 } },
  { label: 'Pune', center: { lat: 18.5204, lng: 73.8567 } },
  { label: 'Bhubaneswar', center: { lat: 20.2961, lng: 85.8245 } },
  { label: 'Siliguri', center: { lat: 26.7271, lng: 88.3953 } },
  { label: 'Jaipur', center: { lat: 26.9124, lng: 75.7873 } }
];

const CATEGORIES = [
  { id: 'Hospital', queryTerm: 'hospitals', pinBg: '#e11d48', pinBorder: '#881337' },
  { id: 'Pharmacy', queryTerm: '24 hour pharmacy medical store', pinBg: '#0284c7', pinBorder: '#0c4a6e' },
  { id: 'Diagnostic Lab', queryTerm: 'diagnostic pathology lab', pinBg: '#0d9488', pinBorder: '#134e4a' },
  { id: 'Emergency Clinic', queryTerm: 'emergency medical clinic', pinBg: '#d97706', pinBorder: '#78350f' }
];

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

function HospitalMapInner({
  cityQuery,
  category,
  lang,
  onFacilitiesUpdate,
  selectedId,
  onSelectFacility,
  onLoadingChange,
  onErrorChange
}: {
  cityQuery: string;
  category: string;
  lang: LangCode;
  onFacilitiesUpdate: (list: DiscoveredFacility[]) => void;
  selectedId: string | null;
  onSelectFacility: (fac: DiscoveredFacility | null) => void;
  onLoadingChange: (loading: boolean) => void;
  onErrorChange: (msg: string | null) => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const coreLib = useMapsLibrary('core');

  const [markers, setMarkers] = useState<DiscoveredFacility[]>([]);

  const callbacksRef = useRef({
    onFacilitiesUpdate,
    onLoadingChange,
    onErrorChange
  });
  callbacksRef.current = {
    onFacilitiesUpdate,
    onLoadingChange,
    onErrorChange
  };

  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);

  const selectedFacility = markers.find((m) => m.id === selectedId) || null;

  // Pan map smoothly when user clicks a facility card in the side list
  useEffect(() => {
    if (!map || !selectedFacility) return;
    map.panTo({ lat: selectedFacility.lat, lng: selectedFacility.lng });
    if ((map.getZoom() || 12) < 14) {
      map.setZoom(14);
    }
  }, [map, selectedFacility]);

  // Execute Places API (New) Text Search whenever cityQuery or category changes (guarded against loops/retries)
  useEffect(() => {
    if (!placesLib || !coreLib || !cityQuery.trim()) return;
    const requestKey = `${cityQuery.trim().toLowerCase()}|${category}|${lang}`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    const catMeta = CATEGORIES.find((c) => c.id === category) || CATEGORIES[0];
    const textQuery = `${catMeta.queryTerm} in ${cityQuery.trim()}`;

    const runSearch = async () => {
      callbacksRef.current.onLoadingChange(true);
      callbacksRef.current.onErrorChange(null);

      try {
        const placeClass = placesLib.Place as unknown as {
          searchByText: (req: Record<string, unknown>) => Promise<{
            places?: Array<Record<string, any>>;
          }>;
        };

        const response = await placeClass.searchByText({
          textQuery,
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'rating',
            'userRatingCount',
            'regularOpeningHours',
            'nationalPhoneNumber',
            'googleMapsURI',
            'businessStatus'
          ],
          maxResultCount: 12,
          language: lang === 'bn' ? 'bn' : lang === 'hi' ? 'hi' : 'en'
        });

        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;

        const rawPlaces = response?.places || [];
        const mapped: DiscoveredFacility[] = [];

        const bounds = new coreLib.LatLngBounds();

        for (const p of rawPlaces) {
          const loc = p.location;
          if (!loc) continue;
          const lat = typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
          const lng = typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);
          if (Number.isNaN(lat) || Number.isNaN(lng)) continue;

          bounds.extend({ lat, lng });

          let isOpenNow: boolean | null = null;
          try {
            if (typeof p.isOpen === 'function') {
              isOpenNow = await p.isOpen();
            }
          } catch {
            isOpenNow = null;
          }

          mapped.push({
            id: String(p.id || `${lat}_${lng}`),
            name: String(p.displayName || 'Healthcare Facility'),
            address: String(p.formattedAddress || cityQuery),
            lat,
            lng,
            rating: typeof p.rating === 'number' ? p.rating : null,
            userRatingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : null,
            phone: p.nationalPhoneNumber ? String(p.nationalPhoneNumber) : null,
            isOpen: isOpenNow,
            mapsUri: p.googleMapsURI ? String(p.googleMapsURI) : null,
            category
          });
        }

        if (cancelled) return;
        setMarkers(mapped);
        callbacksRef.current.onFacilitiesUpdate(mapped);

        if (map && mapped.length > 0) {
          map.fitBounds(bounds, { top: 48, right: 48, bottom: 48, left: 48 });
        }
      } catch (err) {
        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;
        const errMsg = String((err as Error)?.message || err || '');
        if (
          errMsg.includes('RESOURCE_EXHAUSTED') ||
          errMsg.includes('OVER_QUERY_LIMIT') ||
          errMsg.includes('429') ||
          errMsg.includes('Quota')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        callbacksRef.current.onErrorChange(
          'Unable to load place results for this query. Check your connection or try another city.'
        );
        setMarkers([]);
        callbacksRef.current.onFacilitiesUpdate([]);
      } finally {
        if (!cancelled) {
          callbacksRef.current.onLoadingChange(false);
        }
      }
    };

    if (inFlightRef.current?.key !== requestKey) {
      inFlightRef.current = { key: requestKey, promise: runSearch() };
    } else {
      void inFlightRef.current.promise;
    }

    return () => {
      cancelled = true;
    };
  }, [placesLib, coreLib, map, cityQuery, category, lang]);

  const catStyle = CATEGORIES.find((c) => c.id === category) || CATEGORIES[0];

  return (
    <>
      {markers.map((fac) => (
        <AdvancedMarker
          key={fac.id}
          position={{ lat: fac.lat, lng: fac.lng }}
          title={fac.name}
          onClick={() => onSelectFacility(fac)}
        >
          <Pin
            background={selectedId === fac.id ? '#0f172a' : catStyle.pinBg}
            borderColor={catStyle.pinBorder}
            glyphColor="#ffffff"
            scale={selectedId === fac.id ? 1.25 : 1.0}
          />
        </AdvancedMarker>
      ))}

      {selectedFacility && (
        <InfoWindow
          position={{ lat: selectedFacility.lat, lng: selectedFacility.lng }}
          onCloseClick={() => onSelectFacility(null)}
        >
          <div className="max-w-[230px] p-1 space-y-1 text-slate-900">
            <p className="text-xs font-extrabold leading-snug">{selectedFacility.name}</p>
            <p className="text-[11px] text-slate-600 leading-snug">{selectedFacility.address}</p>
            {selectedFacility.rating && (
              <p className="text-[11px] font-bold text-amber-600">
                ★ {selectedFacility.rating} ({selectedFacility.userRatingCount || 0})
              </p>
            )}
            <a
              href={
                selectedFacility.mapsUri ||
                `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  `${selectedFacility.name} ${selectedFacility.address}`
                )}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 underline pt-0.5"
            >
              Open in Google Maps <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export default function NearbyMapEmergencyView({
  patient,
  lang,
  t,
  onToast
}: NearbyMapEmergencyViewProps) {
  const [cityInput, setCityInput] = useState('Kolkata');
  const [activeCity, setActiveCity] = useState('Kolkata');
  const [category, setCategory] = useState('Hospital');
  const [facilities, setFacilities] = useState<DiscoveredFacility[]>([]);
  const [selectedFacility, setSelectedFacility] = useState<DiscoveredFacility | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [revealRef, visible] = useScrollReveal();

  const handleCitySearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cityInput.trim();
    if (!cleaned) {
      onToast('Enter any city or locality name to search hospitals', 'error');
      return;
    }
    setSelectedFacility(null);
    setActiveCity(cleaned);
  };

  return (
    <div className="space-y-6">
      {/* Prominent 1-Tap Emergency SOS Bar */}
      <section className="neo-card bg-rose-500 text-white p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Siren className="h-7 w-7 text-rose-100 shrink-0" />
            <div>
              <h1 className="text-xl font-extrabold">{t.map.sosTitle}</h1>
              <p className="text-xs text-rose-100 mt-0.5">
                Critical Allergy Info Ready for Paramedics · Direct National Emergency Calling
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href="tel:112"
              onClick={() => onToast('Dialing National Emergency 112...', 'info')}
              className="neo-btn inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-rose-700 hover:bg-rose-50"
            >
              <PhoneCall className="h-4 w-4" />
              Call 112 (Emergency)
            </a>
            <a
              href="tel:102"
              onClick={() => onToast('Dialing Ambulance 102...', 'info')}
              className="neo-btn inline-flex items-center gap-1.5 rounded-xl bg-rose-800 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-rose-900"
            >
              <PhoneCall className="h-4 w-4" />
              Ambulance 102
            </a>
            <a
              href={`tel:${patient?.emergencyContact?.phone || '+919830451291'}`}
              onClick={() =>
                onToast(`Calling ${patient?.emergencyContact?.name || 'Emergency Contact'}...`, 'info')
              }
              className="neo-btn inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-black"
            >
              <ShieldAlert className="h-4 w-4" />
              Call {patient?.emergencyContact?.name || 'Emergency Contact'}
            </a>
          </div>
        </div>
      </section>

      {/* Multi-City Google Maps Hospital, Clinic & Pharmacy Finder */}
      <section
        ref={revealRef}
        className={`reveal-section ${visible ? 'is-visible' : ''} space-y-5`}
      >
        <div className="neo-card neo-card-cream p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-slate-950 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-rose-600" />
                {t.map.nearbyTitle} — All Cities (Google Maps)
              </h2>
              <p className="text-xs font-semibold text-slate-700">
                Search verified hospitals, pharmacies, diagnostic labs & clinics in any city worldwide
              </p>
            </div>

            <form onSubmit={handleCitySearchSubmit} className="flex gap-2 w-full lg:w-auto lg:min-w-[360px]">
              <label htmlFor="city-search-input" className="sr-only">
                Search hospitals in any city
              </label>
              <input
                id="city-search-input"
                type="text"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                placeholder="Type any city (e.g. Delhi, Mumbai, Patna, London)..."
                className="flex-1 rounded-xl border-2 border-slate-950 bg-white px-3.5 py-2 text-xs font-bold text-slate-950"
              />
              <button
                type="submit"
                className="neo-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black btn-briefing shrink-0"
              >
                <Search className="h-3.5 w-3.5" /> Search City
              </button>
            </form>
          </div>

          {/* City Quick Presets + Facility Category Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-900/15">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-black uppercase text-slate-600 mr-1">Cities:</span>
              {CITY_PRESETS.map((city) => (
                <button
                  type="button"
                  key={city.label}
                  onClick={() => {
                    setCityInput(city.label);
                    setSelectedFacility(null);
                    setActiveCity(city.label);
                  }}
                  className={`rounded-lg border border-slate-950 px-2.5 py-1 text-[11px] font-extrabold transition-colors ${
                    activeCity.toLowerCase() === city.label.toLowerCase()
                      ? 'bg-slate-950 text-white'
                      : 'bg-white text-slate-900 hover:bg-amber-100'
                  }`}
                >
                  {city.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => {
                    setSelectedFacility(null);
                    setCategory(cat.id);
                  }}
                  className={`rounded-lg border-2 border-slate-950 px-3 py-1 text-xs font-black ${
                    category === cat.id
                      ? 'bg-amber-300 text-slate-950'
                      : 'bg-white text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {cat.id}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Google Map Canvas + Live Places Results List */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 neo-card bg-white p-3.5 space-y-2">
            {!MAPS_API_KEY ? (
              <div className="h-[420px] flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-950 bg-sky-50 p-6 text-center space-y-3">
                <Building2 className="h-8 w-8 text-indigo-700" />
                <p className="text-sm font-black text-slate-950">
                  Google Maps API Key Not Loaded in Environment
                </p>
                <p className="text-xs text-slate-600 max-w-md">
                  Restart the dev server or configure <code>VITE_GOOGLE_MAPS_API_KEY</code> to render live interactive Google Maps across every city.
                </p>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${category} in ${activeCity}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="neo-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black btn-briefing"
                >
                  Open {activeCity} {category}s in Google Maps <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : (
              <div
                data-testid="caretrail-google-map"
                className="h-[420px] sm:h-[460px] w-full rounded-xl border-2 border-slate-950 overflow-hidden bg-sky-50"
              >
                <APIProvider
                  apiKey={MAPS_API_KEY}
                  libraries={['places', 'marker']}
                  language={lang === 'bn' ? 'bn' : lang === 'hi' ? 'hi' : 'en'}
                  region="IN"
                >
                  <GoogleMap
                    mapId="DEMO_MAP_ID"
                    defaultCenter={{ lat: 22.5726, lng: 88.3639 }}
                    defaultZoom={12}
                    gestureHandling="greedy"
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    style={{ width: '100%', height: '100%' }}
                  >
                    <HospitalMapInner
                      cityQuery={activeCity}
                      category={category}
                      lang={lang}
                      onFacilitiesUpdate={setFacilities}
                      selectedId={selectedFacility?.id || null}
                      onSelectFacility={setSelectedFacility}
                      onLoadingChange={setSearching}
                      onErrorChange={setSearchError}
                    />
                  </GoogleMap>
                </APIProvider>
              </div>
            )}
          </div>

          <div className="neo-card bg-white p-4 flex flex-col max-h-[500px]">
            <div className="flex items-center justify-between pb-3 border-b-2 border-slate-900/10">
              <p className="text-xs font-black uppercase text-slate-950">
                {category}s in {activeCity}
              </p>
              <span className="text-[11px] font-mono font-bold text-indigo-700 tabular-nums">
                {searching ? 'Searching...' : `${facilities.length} found`}
              </span>
            </div>

            {searchError && (
              <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-950">
                {searchError}
              </div>
            )}

            <div className="mt-3 space-y-2.5 overflow-y-auto pr-1 flex-1">
              {searching ? (
                <>
                  <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
                  <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
                  <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
                </>
              ) : facilities.length === 0 ? (
                <div className="rounded-xl border-2 border-dashed border-slate-300 p-5 text-center text-xs text-slate-600 space-y-2">
                  <p>No live places loaded yet for {activeCity}.</p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${category} in ${activeCity}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-700 font-bold underline"
                  >
                    Search directly on Google Maps <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ) : (
                facilities.map((fac) => {
                  const active = selectedFacility?.id === fac.id;
                  return (
                    <div
                      key={fac.id}
                      className={`neo-card-sm p-3.5 transition-colors ${
                        active ? 'bg-amber-100' : 'bg-[#fff9e6] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-black text-slate-700">{fac.category}</span>
                        {fac.rating && (
                          <span className="inline-flex items-center gap-0.5 font-black text-amber-700">
                            <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                            {fac.rating} ({fac.userRatingCount || 0})
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedFacility(fac)}
                        className="text-left mt-1 text-sm font-black text-slate-950 hover:text-indigo-700 leading-snug"
                      >
                        {fac.name}
                      </button>
                      <p className="text-[11px] text-slate-600 mt-0.5">{fac.address}</p>

                      {fac.isOpen !== null && (
                        <p
                          className={`text-[11px] font-extrabold mt-1 ${
                            fac.isOpen ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {fac.isOpen ? 'Open Now' : 'Currently Closed'}
                        </p>
                      )}

                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {fac.phone && (
                          <a
                            href={`tel:${fac.phone}`}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold btn-save"
                          >
                            <PhoneCall className="h-3 w-3" /> Call
                          </a>
                        )}
                        <a
                          href={
                            fac.mapsUri ||
                            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              `${fac.name} ${fac.address}`
                            )}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold btn-briefing"
                        >
                          <Navigation className="h-3 w-3" /> Directions
                        </a>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
