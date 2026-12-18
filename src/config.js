// ─────────────────────────────────────────────────────────────
// Web app configuration
// ─────────────────────────────────────────────────────────────
//
// USE_MOCK_API = true  → runs on the built-in sample data (src/services/mockDb.js).
// USE_MOCK_API = false → every call goes to the MyDriver backend at API_BASE_URL.
//
// API_BASE_URL: set VITE_API_URL in a .env.local file (see .env.example), or leave it
// unset to use port 5000 on the same computer the app is opened from — e.g.
//   http://localhost:5180      → http://localhost:5000/api
//   http://192.168.1.10:5180   → http://192.168.1.10:5000/api   (phone on the same Wi-Fi)

export const USE_MOCK_API = false;

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5000/api`;

// How often (ms) to refresh bookings & notifications when using the real API.
export const POLL_INTERVAL = 5000;
