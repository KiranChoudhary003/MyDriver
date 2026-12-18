// ─────────────────────────────────────────────────────────────
// Single place every screen gets data from.
//
// While USE_MOCK_API is true (src/config.js) calls go to the in-memory
// sample backend in mockDb.js. Set it to false and the same calls go
// to your REST API. Endpoints the app expects:
//
//   GET    /users/me                       → user
//   PUT    /users/me                       { name, email } → user
//   GET    /drivers/nearby?lat=&lng=&vehicle_type=  → driver[] (+ distance_km)
//   POST   /bookings/estimate              { vehicle_type, duration_hours } → { duration_hours, fare_amount }
//   GET    /bookings                       → booking[]  (newest first)
//   GET    /bookings/:id                   → booking
//   POST   /bookings                       { pickup_address, pickup_lat, pickup_lng, drop_address,
//                                             drop_lat, drop_lng, scheduled_time, duration_hours,
//                                             vehicle_type, payment_method } → booking
//          Every booking is a round trip, so drop_* is always the same as pickup_*.
//   PATCH  /bookings/:id/cancel            → booking
//   POST   /bookings/:id/pay               → booking
//   POST   /bookings/:id/rating            { stars, comment } → booking
//   GET    /payments                       → payment[]
//   GET    /drivers/permanent?lat=&lng=&vehicle_type=  → driver[] who want a permanent job
//                                                      (+ expected_salary, preferred_shift, distance_km)
//   POST   /hires                          { driver_id, monthly_salary, shift, start_date,
//                                             work_location, notes } → hire
//   GET    /hires                          → hire[]  (newest first, driver joined in)
//   PATCH  /hires/:id/cancel               → hire
//   GET    /notifications                  → notification[]
//   PATCH  /notifications/:id/read         → ok
//   PATCH  /notifications/read-all         → ok
//
// A booking is returned with its driver and rating joined in:
//   { ...bookingFields, driver: {...} | null, rating: {...} | null }
//
// Every request carries the Firebase ID token as "Authorization: Bearer <token>",
// so the backend can verify the user with the Firebase Admin SDK.
// ─────────────────────────────────────────────────────────────
import axios from 'axios';
import auth from '@react-native-firebase/auth';
import { API_BASE_URL, POLL_INTERVAL, USE_MOCK_API } from '../config';
import * as mock from './mockDb';
import { loadSession, saveSession } from '../web/storage';
import { disablePush, enablePush } from '../web/push';

const http = axios.create({ baseURL: API_BASE_URL, timeout: 15000 });

// Token from the MyDriver backend's OTP login (POST /auth/verify).
// Web: also kept in localStorage so a page reload doesn't sign the user out.
const TOKEN_KEY = 'mydriver.token';
let backendToken = loadSession(TOKEN_KEY);

http.interceptors.request.use(async (config) => {
  const user = auth().currentUser;
  if (backendToken) {
    config.headers.Authorization = `Bearer ${backendToken}`;
  } else if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (res) => res,
  (err) => {
    // Web: a saved login the server no longer accepts → forget it, so the app shows Login.
    if (err.response?.status === 401 && backendToken) {
      backendToken = null;
      saveSession(TOKEN_KEY, null);
    }
    const message =
      err.response?.data?.message ||
      (err.code === 'ECONNABORTED' ? 'The server took too long to respond.' : null) ||
      (!err.response ? 'Cannot reach the server. Check your internet connection.' : err.message);
    return Promise.reject(new Error(message));
  }
);

const data = (promise) => promise.then((res) => res.data);
const currentFirebaseUser = () => auth().currentUser;

const api = {
  // ── login with the MyDriver backend (used when USE_MOCK_API is false) ──
  // Sign in / register with an emailed 6-digit code.
  sendOtp: (email) => data(http.post('/auth/otp', { email })),
  verifyOtp: async (email, code) => {
    const res = await data(http.post('/auth/verify', { email, code, role: 'user' }));
    backendToken = res.token;
    saveSession(TOKEN_KEY, backendToken);
    return res;
  },
  isSignedIn: () => !!backendToken || !!auth().currentUser,

  // ── profile ──
  getProfile: () =>
    USE_MOCK_API ? mock.getProfile(currentFirebaseUser()) : data(http.get('/users/me')),

  saveProfile: async (profile) => {
    const fbUser = currentFirebaseUser();
    // Keep the name on the Firebase account too, so it survives app restarts.
    if (fbUser && profile.name && fbUser.displayName !== profile.name) {
      try {
        await fbUser.updateProfile({ displayName: profile.name });
      } catch (e) {
        // Not critical — the profile is still saved below.
      }
    }
    return USE_MOCK_API
      ? mock.saveProfile(fbUser, profile)
      : data(http.put('/users/me', profile));
  },

  // ── drivers ──
  getNearbyDrivers: ({ latitude, longitude, vehicle_type } = {}) =>
    USE_MOCK_API
      ? mock.getNearbyDrivers({ latitude, longitude, vehicle_type })
      : data(http.get('/drivers/nearby', { params: { lat: latitude, lng: longitude, vehicle_type } })),

  // ── permanent drivers (monthly hire) ──
  getPermanentDrivers: ({ latitude, longitude, vehicle_type } = {}) =>
    USE_MOCK_API
      ? mock.getPermanentDrivers({ latitude, longitude, vehicle_type })
      : data(http.get('/drivers/permanent', { params: { lat: latitude, lng: longitude, vehicle_type } })),

  getHireRequests: () => (USE_MOCK_API ? mock.getHireRequests() : data(http.get('/hires'))),

  createHireRequest: (payload) =>
    USE_MOCK_API ? mock.createHireRequest(payload) : data(http.post('/hires', payload)),

  cancelHireRequest: (id) =>
    USE_MOCK_API ? mock.cancelHireRequest(id) : data(http.patch(`/hires/${id}/cancel`)),

  // ── bookings ──
  estimateFare: (payload) =>
    USE_MOCK_API ? mock.estimateFare(payload) : data(http.post('/bookings/estimate', payload)),

  getBookings: () => (USE_MOCK_API ? mock.getBookings() : data(http.get('/bookings'))),

  getBooking: (id) => (USE_MOCK_API ? mock.getBooking(id) : data(http.get(`/bookings/${id}`))),

  createBooking: (payload) =>
    USE_MOCK_API ? mock.createBooking(payload) : data(http.post('/bookings', payload)),

  cancelBooking: (id) =>
    USE_MOCK_API ? mock.cancelBooking(id) : data(http.patch(`/bookings/${id}/cancel`)),

  // ── payments ──
  // Online payments (UPI/Card) would go through a gateway such as Razorpay
  // before this call; the backend then records the payment.
  payBooking: (id) => (USE_MOCK_API ? mock.payBooking(id) : data(http.post(`/bookings/${id}/pay`))),

  getPayments: () => (USE_MOCK_API ? mock.getPayments() : data(http.get('/payments'))),

  // ── ratings ──
  rateBooking: (id, rating) =>
    USE_MOCK_API ? mock.rateBooking(id, rating) : data(http.post(`/bookings/${id}/rating`, rating)),

  // ── notifications ──
  getNotifications: () =>
    USE_MOCK_API ? mock.getNotifications() : data(http.get('/notifications')),

  markNotificationRead: (id) =>
    USE_MOCK_API
      ? mock.markNotificationRead(id)
      : data(http.patch(id == null ? '/notifications/read-all' : `/notifications/${id}/read`)),

  // ── live updates ──
  // Calls `onChange` whenever data may have changed. Returns an unsubscribe function.
  subscribe: (onChange) => {
    if (USE_MOCK_API) return mock.subscribe(onChange);
    const timer = setInterval(onChange, POLL_INTERVAL);
    // A push notification arrived while the app is open (web/push.js): refresh now.
    const onPush = () => onChange();
    window.addEventListener('mydriver:push', onPush);
    return () => {
      clearInterval(timer);
      window.removeEventListener('mydriver:push', onPush);
    };
  },

  // ── push notifications (Firebase Cloud Messaging) ──
  // Registers this device with the backend; ask=true also opens the browser's permission pop-up (from a tap).
  enablePush: (ask = false) => (USE_MOCK_API || !backendToken ? Promise.resolve(null) : enablePush((token) => http.post('/push/tokens', { token, platform: 'web' }), { ask })),

  // ── session ──
  signOut: async () => {
    if (USE_MOCK_API) mock.clearSession();
    else if (backendToken) await disablePush((token) => http.delete('/push/tokens', { data: { token } }));
    backendToken = null;
    saveSession(TOKEN_KEY, null);
    if (auth().currentUser) await auth().signOut();
  },
};

export default api;
