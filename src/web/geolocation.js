// @react-native-community/geolocation for the web, on top of the browser's navigator.geolocation.
// Browsers only share location on https:// pages (or http://localhost).

const browserGeo = () => (typeof navigator !== 'undefined' ? navigator.geolocation : undefined);

const toPosition = (p) => ({
  coords: {
    latitude: p.coords.latitude,
    longitude: p.coords.longitude,
    accuracy: p.coords.accuracy,
    altitude: p.coords.altitude,
    altitudeAccuracy: p.coords.altitudeAccuracy,
    heading: p.coords.heading,
    speed: p.coords.speed,
  },
  timestamp: p.timestamp,
});

const toError = (e) => {
  const insecure = typeof window !== 'undefined' && !window.isSecureContext;
  const messages = {
    1: insecure
      ? 'Location only works when the app is opened over https:// (or on localhost).'
      : 'Location permission was denied. Allow location for this site in your browser settings.',
    2: 'Your location is not available right now.',
    3: 'Finding your location took too long.',
  };
  return { code: e?.code || 2, message: messages[e?.code] || e?.message || 'Location is not available.' };
};

const unavailable = (error) => error && error(toError({ code: 2 }));

const Geolocation = {
  setRNConfiguration() {},
  requestAuthorization(success, error) {
    const geo = browserGeo();
    if (!geo) return unavailable(error);
    geo.getCurrentPosition(() => success && success(), (e) => error && error(toError(e)));
  },
  getCurrentPosition(success, error, options = {}) {
    const geo = browserGeo();
    if (!geo) return unavailable(error);
    geo.getCurrentPosition(
      (p) => success(toPosition(p)),
      (e) => error && error(toError(e)),
      { enableHighAccuracy: options.enableHighAccuracy, timeout: options.timeout, maximumAge: options.maximumAge }
    );
  },
  watchPosition(success, error, options = {}) {
    const geo = browserGeo();
    if (!geo) {
      unavailable(error);
      return -1;
    }
    return geo.watchPosition(
      (p) => success(toPosition(p)),
      (e) => error && error(toError(e)),
      { enableHighAccuracy: options.enableHighAccuracy, timeout: options.timeout, maximumAge: options.maximumAge }
    );
  },
  clearWatch(id) {
    const geo = browserGeo();
    if (geo && id != null && id >= 0) geo.clearWatch(id);
  },
  stopObserving() {},
};

export default Geolocation;
