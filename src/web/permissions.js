// react-native-permissions for the web.
// The browser asks the user itself the first time the app reads the location, so the app
// is told "granted" here and a refusal shows up as a normal location error instead
// (the app then lets the user pick the place on the map).
export const RESULTS = {
  UNAVAILABLE: 'unavailable',
  DENIED: 'denied',
  LIMITED: 'limited',
  GRANTED: 'granted',
  BLOCKED: 'blocked',
};

const names = new Proxy({}, { get: (_, key) => String(key) });
export const PERMISSIONS = { ANDROID: names, IOS: names, WINDOWS: names };

export const check = async () => RESULTS.GRANTED;
export const request = async () => RESULTS.GRANTED;
export const checkMultiple = async (list) => Object.fromEntries(list.map((p) => [p, RESULTS.GRANTED]));
export const requestMultiple = checkMultiple;
export const checkNotifications = async () => ({ status: RESULTS.GRANTED, settings: {} });
export const requestNotifications = checkNotifications;
export const openSettings = async () => {};

export default { RESULTS, PERMISSIONS, check, request, checkMultiple, requestMultiple, checkNotifications, requestNotifications, openSettings };
