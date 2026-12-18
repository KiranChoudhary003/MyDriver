// Keeps the login across page reloads (the phone app keeps it in memory while it runs).
export const loadSession = (key) => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

export const saveSession = (key, value) => {
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    // Private mode or storage blocked: the user just signs in again next time.
  }
};
