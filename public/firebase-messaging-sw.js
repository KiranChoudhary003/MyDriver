/* Shows push notifications (Firebase Cloud Messaging) while the app is closed or in the background.
 * Registered by src/web/push.js, which passes the Firebase config in this file's URL
 * (files in public/ can't read .env). Keep the version below the same as "firebase" in package.json. */

// Tapping a notification opens (or focuses) the app.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => new URL(c.url).origin === self.location.origin && 'focus' in c);
      return open ? open.focus() : self.clients.openWindow('/');
    })
  );
});

importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

const params = new URL(self.location.href).searchParams;
const TITLE = params.get('title') || 'MyDriver';
const ICON = params.get('icon') || '/pwa-192.png';

firebase.initializeApp({
  apiKey: params.get('apiKey'),
  authDomain: params.get('authDomain'),
  projectId: params.get('projectId'),
  messagingSenderId: params.get('messagingSenderId'),
  appId: params.get('appId'),
});

// The backend sends data-only messages: { title, body, type, notification_id, booking_id, hire_id }.
firebase.messaging().onBackgroundMessage((payload) => {
  const d = payload.data || {};
  return self.registration.showNotification(d.title || TITLE, {
    body: d.body || '',
    icon: ICON,
    badge: ICON,
    tag: `n-${d.notification_id || Date.now()}`,
    requireInteraction: d.type === 'Alert',
    data: d,
  });
});
