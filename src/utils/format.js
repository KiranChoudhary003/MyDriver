const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const formatCurrency = (amount) =>
  `₹${Math.round(Number(amount) || 0).toLocaleString('en-IN')}`;

export const formatTime = (value) => {
  const d = new Date(value);
  let h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
};

export const formatDate = (value) => {
  const d = new Date(value);
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

export const formatDateTime = (value) => {
  if (!value) return '';
  return `${formatDate(value)} · ${formatTime(value)}`;
};

export const timeAgo = (value) => {
  const diff = Math.max(0, Date.now() - new Date(value).getTime()) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hr ago`;
  return formatDate(value);
};

export const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'U';

// Straight-line distance between two coordinates in km.
export const haversineKm = (lat1, lng1, lat2, lng2) => {
  if ([lat1, lng1, lat2, lng2].some((v) => v == null)) return null;
  const toRad = (x) => (x * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};

// Day options for scheduling: Today, Tomorrow, and the day after.
export const getScheduleDays = () => {
  const out = [];
  for (let i = 0; i < 3; i++) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i);
    out.push({
      key: d.toDateString(),
      label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : formatDate(d),
      date: d,
    });
  }
  return out;
};

// 30-minute time slots for a given day (from now + 30 min when the day is today).
export const getTimeSlots = (day) => {
  const slots = [];
  const start = new Date(day);
  start.setHours(6, 0, 0, 0);
  const end = new Date(day);
  end.setHours(23, 30, 0, 0);
  const earliest = Date.now() + 30 * 60 * 1000;
  for (let t = start.getTime(); t <= end.getTime(); t += 30 * 60 * 1000) {
    if (t >= earliest) slots.push(new Date(t));
  }
  return slots;
};

export const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
