// Universal Any-Location Engine:
// Open-Meteo Geocoding + Open-Meteo Live Weather + Dynamic Local Buyers Generator

export const DEFAULT_LOCATION = {
  locationName: 'Nashik, Maharashtra, India',
  shortName: 'Nashik',
  lat: 19.9975,
  lon: 73.7898,
};

export async function searchLocations(query) {
  const q = String(query || '').trim();
  if (q.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Geocoding service error');
  const data = await res.json();
  return (data.results || []).map((r) => ({
    id: `${r.id}-${r.latitude}-${r.longitude}`,
    shortName: r.name,
    locationName: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
    lat: Number(r.latitude),
    lon: Number(r.longitude),
  }));
}

export async function fetchLiveWeather(lat, lon) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code&hourly=precipitation_probability&forecast_days=1`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Weather API unavailable');
    const data = await res.json();
    const current = data.current || {};
    const hourlyProb = data.hourly?.precipitation_probability || [];
    const maxRainProb = hourlyProb.length ? Math.max(...hourlyProb.slice(0, 12)) : 15;
    return {
      temperature_c: Math.round((current.temperature_2m ?? 29) * 10) / 10,
      humidity_pct: Math.round(current.relative_humidity_2m ?? 65),
      rain_prob: Math.round(maxRainProb),
      source: 'Open-Meteo Live',
    };
  } catch {
    return {
      temperature_c: 29.5,
      humidity_pct: 66,
      rain_prob: 18,
      source: 'Simulated Weather',
    };
  }
}

export function generateLocalBuyers(locationName = 'Nashik', lat = 19.9975, lon = 73.7898) {
  const city = String(locationName).split(',')[0].trim() || 'Local';
  const seed = Math.abs(Math.round((lat + lon) * 100)) % 9;

  return [
    {
      buyerUserId: 'BUY-201',
      name: `Hotel Mehfil Inn (${city})`,
      category: 'Hotel',
      distanceKm: Number((2.1 + (seed % 3) * 0.6).toFixed(1)),
      needItems: ['tomato', 'onion', 'capsicum', 'paneer_peas'],
      preferredLabel: 'Tomato, Onion, Capsicum',
      dailyVolumeKg: 240,
      paymentTerm: 'Same-Day UPI / Cash',
      coordinates: { lat: lat + 0.008, lon: lon - 0.006 },
    },
    {
      buyerUserId: 'BUY-202',
      name: `D-Mart Fresh Hub — ${city}`,
      category: 'Mall',
      distanceKm: Number((3.5 + (seed % 4) * 0.7).toFixed(1)),
      needItems: ['potato', 'onion', 'banana', 'grapes'],
      preferredLabel: 'Onion, Potato, Banana, Grapes',
      dailyVolumeKg: 950,
      paymentTerm: '24h Direct Bank Transfer',
      coordinates: { lat: lat - 0.011, lon: lon + 0.009 },
    },
    {
      buyerUserId: 'BUY-203',
      name: `${city} Spice & Kitchen Co.`,
      category: 'Restaurant',
      distanceKm: Number((1.8 + (seed % 3) * 0.5).toFixed(1)),
      needItems: ['green_chili', 'coriander', 'ginger', 'tomato'],
      preferredLabel: 'Green Chili, Coriander, Ginger',
      dailyVolumeKg: 140,
      paymentTerm: 'Instant Farm-Gate Settlement',
      coordinates: { lat: lat + 0.004, lon: lon + 0.007 },
    },
    {
      buyerUserId: 'BUY-204',
      name: `Greenwoods Residency Society (${city})`,
      category: 'Customer Society',
      distanceKm: Number((2.9 + (seed % 5) * 0.4).toFixed(1)),
      needItems: ['mango', 'spinach', 'okra', 'pomegranate'],
      preferredLabel: 'Mango, Spinach, Okra, Pomegranate',
      dailyVolumeKg: 310,
      paymentTerm: 'Weekend Group Cart UPI',
      coordinates: { lat: lat - 0.006, lon: lon - 0.008 },
    },
  ];
}
