import './web/polyfills';
import './index.css';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { AlertHost } from './web/Alert';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <AlertHost />
  </React.StrictMode>
);

// Installable app + works offline after the first visit. A new version is picked up
// automatically the next time the app is opened.
registerSW({ immediate: true });
