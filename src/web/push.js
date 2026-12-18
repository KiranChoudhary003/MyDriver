// Push notifications with Firebase Cloud Messaging (FCM).
//
// After login the app asks the browser for permission, gets this device's FCM token and sends it
// to the backend (POST /push/tokens). The backend then pushes every new notification to it —
// the phone shows it even when the app is closed (public/firebase-messaging-sw.js).
// On logout the token is removed again.
//
// Needs the Firebase web app config in .env.local (see .env.example). Without it push is simply off.
// iPhone / iPad: only works after "Add to Home Screen" (iOS 16.4 or newer).
import { getApps, initializeApp } from 'firebase/app';
import { deleteToken, getMessaging, getToken, isSupported, onMessage } from 'firebase/messaging';

const env = import.meta.env;
const PROJECT_ID = env.VITE_FIREBASE_PROJECT_ID || 'mydriver-5fd69';
export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || `${PROJECT_ID}.firebaseapp.com`,
  projectId: PROJECT_ID,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: env.VITE_FIREBASE_APP_ID || '',
};
const VAPID_KEY = env.VITE_FIREBASE_VAPID_KEY || undefined; // optional; Firebase's default key is used without it
const APP_TITLE = 'MyDriver';
const ICON = '/pwa-192.png';

const isConfigured = () => !!(firebaseConfig.apiKey && firebaseConfig.messagingSenderId && firebaseConfig.appId);

let messaging = null;
let registration = null;
let currentToken = null;
let stopForeground = null;

// 'unsupported' | 'not-configured' | 'default' (not asked yet) | 'granted' | 'denied'
export const pushStatus = () => {
  if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) return 'unsupported';
  if (!isConfigured()) return 'not-configured';
  return Notification.permission;
};

// Asks the browser for notification permission (call it from a tap). Registering the device
// with the backend happens after login (enablePush). Returns pushStatus() afterwards.
export const requestPushPermission = async () => {
  if (pushStatus() !== 'default') return pushStatus();
  try {
    await Notification.requestPermission();
  } catch (e) {
    // Very old Safari: callback-only API; the status below is still right.
  }
  return pushStatus();
};

// register(token) saves the token with the backend. Returns the token, or null when push stays off.
// ask: false → only register when permission was already given (no browser pop-up); the first-open
// card (components/PushPrompt) and the Notifications screen button do the asking.
export const enablePush = async (register, { ask = true } = {}) => {
  try {
    const status = pushStatus();
    if (status === 'not-configured') {
      console.info('[push] Firebase web config is missing in .env.local — push notifications are off.');
      return null;
    }
    if (status === 'unsupported' || status === 'denied' || (status === 'default' && !ask) || !(await isSupported())) return null;
    const permission = status === 'granted' ? 'granted' : await Notification.requestPermission();
    if (permission !== 'granted') return null;

    const app = getApps()[0] || initializeApp(firebaseConfig);
    messaging = messaging || getMessaging(app);
    // The worker gets the same config through its URL (files in public/ can't read .env).
    const params = new URLSearchParams({ ...firebaseConfig, title: APP_TITLE, icon: ICON });
    registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${params}`, {
      scope: '/firebase-cloud-messaging-push-scope',
    });
    const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
    if (!token) return null;
    currentToken = token;
    await register(token);

    // App open: show the notification too, and let the screens refresh right away.
    if (!stopForeground) {
      stopForeground = onMessage(messaging, (payload) => {
        const d = payload.data || {};
        window.dispatchEvent(new CustomEvent('mydriver:push', { detail: d }));
        registration?.showNotification(d.title || APP_TITLE, { body: d.body || '', icon: ICON, badge: ICON, tag: `n-${d.notification_id || Date.now()}` });
      });
    }
    return token;
  } catch (e) {
    console.warn('[push] Could not turn on notifications:', e.message);
    return null;
  }
};

// unregister(token) removes the token from the backend. Call before the login token is forgotten.
export const disablePush = async (unregister) => {
  const token = currentToken;
  currentToken = null;
  if (!token) return;
  try {
    await unregister(token);
  } catch (e) {
    // Signed out anyway; the backend drops tokens FCM reports as gone.
  }
  try {
    if (messaging) await deleteToken(messaging);
  } catch (e) {
    // ignore
  }
};
