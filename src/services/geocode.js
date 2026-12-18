// Address lookup using OpenStreetMap's free Nominatim service (no API key).
// Usage policy: at most ~1 request/second and no search-as-you-type,
// so the map screen waits until the map stops moving and only searches
// when the user presses Search.
// For production traffic, switch these two functions to a paid provider
// (e.g. Google Places) — nothing else in the app needs to change.

const BASE = 'https://nominatim.openstreetmap.org';
const HEADERS = {
  'User-Agent': 'MyDriver/0.0.1 (driver booking app)',
  'Accept-Language': 'en',
};

// "Shop name, Road, Area, City" — short and readable.
const shortName = (r = {}) => {
  const a = r.address || {};
  const parts = [
    r.name,
    a.house_number && a.road ? `${a.house_number} ${a.road}` : a.road,
    a.neighbourhood || a.suburb || a.quarter,
    a.city || a.town || a.village || a.county,
  ].filter(Boolean);
  const unique = parts.filter((p, i) => parts.indexOf(p) === i);
  return unique.slice(0, 3).join(', ') || r.display_name || '';
};

const getJson = async (url) => {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`Address lookup failed (${res.status})`);
  return res.json();
};

export const reverseGeocode = async (lat, lng) => {
  const j = await getJson(
    `${BASE}/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
  );
  return { address: shortName(j), full: j.display_name || '' };
};

export const searchPlaces = async (query, near) => {
  const params = [
    `q=${encodeURIComponent(query)}`,
    'format=jsonv2',
    'addressdetails=1',
    'limit=6',
    'countrycodes=in',
  ];
  if (near?.lat != null) {
    // Prefer results around the user, without excluding others.
    const d = 0.5;
    params.push(`viewbox=${near.lng - d},${near.lat + d},${near.lng + d},${near.lat - d}`);
  }
  const list = await getJson(`${BASE}/search?${params.join('&')}`);
  return (list || []).map((r) => ({
    id: String(r.place_id),
    title: shortName(r),
    subtitle: r.display_name,
    lat: Number(r.lat),
    lng: Number(r.lon),
  }));
};

export const coordsLabel = (lat, lng) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
