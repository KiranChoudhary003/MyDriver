// ─────────────────────────────────────────────────────────────
// In-memory sample backend, used while USE_MOCK_API = true.
//
// Records use the same field names as the database design
// (users, drivers, bookings, payments, ratings, notifications).
// Drivers, statuses and payment methods mirror the admin panel's
// sample data. Data resets when the app restarts.
//
// It also simulates a driver accepting, starting and finishing a
// booking so the whole user flow can be tried without a backend.
// ─────────────────────────────────────────────────────────────
import { calcFare, DEFAULT_DURATION } from '../utils/constants';
import { haversineKm } from '../utils/format';

const JAIPUR = { latitude: 26.9124, longitude: 75.7873 };

// Seconds between simulated status changes.
export const SIMULATION = { acceptAfter: 4, startAfter: 8, completeAfter: 12 };

const now = () => new Date().toISOString();
const delay = (value, ms = 250) =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms));
const clone = (v) => JSON.parse(JSON.stringify(v));

// offset = position relative to the user, so drivers always appear nearby.
const DRIVERS = [
  { id: 1, name: 'Anil Singh', phone: '9876543210', email: 'anil@driver.com', license_number: 'RJ14 20180012345', experience_years: 3, rating: 4.5, is_verified: true, vehicle_type: 'Two Wheeler', availability_status: 'Online', open_to_permanent: true, expected_salary: 14000, preferred_shift: 'Day', offset: [0.006, 0.004] },
  { id: 2, name: 'Sunita Mehra', phone: '9123456780', email: 'sunita@driver.com', license_number: 'RJ14 20160098765', experience_years: 5, rating: 4.8, is_verified: true, vehicle_type: 'Four Wheeler', availability_status: 'Online', open_to_permanent: true, expected_salary: 18000, preferred_shift: 'Flexible', offset: [-0.008, 0.005] },
  { id: 3, name: 'Ravi Kumar', phone: '9988776655', email: 'ravi@driver.com', license_number: 'RJ14 20140045678', experience_years: 7, rating: 4.2, is_verified: true, vehicle_type: 'Truck', availability_status: 'Online', open_to_permanent: false, expected_salary: 0, preferred_shift: 'Day', offset: [0.012, -0.01] },
  { id: 4, name: 'Meena Chaudhary', phone: '8899776655', email: 'meena@driver.com', license_number: 'RJ14 20170034567', experience_years: 4, rating: 4.3, is_verified: false, vehicle_type: 'Taxi', availability_status: 'Offline', open_to_permanent: true, expected_salary: 16000, preferred_shift: 'Day', offset: [-0.004, -0.009] },
  { id: 5, name: 'Amit Meena', phone: '9829012345', email: 'amit@driver.com', license_number: 'RJ14 20150023456', experience_years: 6, rating: 4.6, is_verified: true, vehicle_type: 'Four Wheeler', availability_status: 'Online', open_to_permanent: true, expected_salary: 20000, preferred_shift: 'Day', offset: [0.003, -0.007] },
  { id: 6, name: 'Suresh Rawat', phone: '9414056789', email: 'suresh@driver.com', license_number: 'RJ14 20130067890', experience_years: 9, rating: 4.7, is_verified: true, vehicle_type: 'Taxi', availability_status: 'Online', open_to_permanent: true, expected_salary: 22000, preferred_shift: 'Flexible', offset: [-0.01, 0.002] },
];

const db = {
  user: null,
  drivers: DRIVERS.map((d) => ({ ...d, created_at: now() })),
  bookings: [],
  hires: [],
  payments: [],
  ratings: [],
  notifications: [],
  origin: JAIPUR,
  seq: { booking: 100, hire: 0, payment: 1, rating: 1, notification: 1 },
};

// ── change listeners (the app re-reads data when something changes) ──
const listeners = new Set();
export const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const emit = () => listeners.forEach((fn) => fn());

const notify = (message, type = 'Info', driver_id = null) => {
  db.notifications.unshift({
    id: db.seq.notification++,
    user_id: db.user?.id ?? null,
    driver_id,
    message,
    type,
    is_read: false,
    created_at: now(),
  });
};

const driverWithPosition = (d) => ({
  ...d,
  current_lat: db.origin.latitude + d.offset[0],
  current_lng: db.origin.longitude + d.offset[1],
});

const publicDriver = (d) => {
  if (!d) return null;
  const { offset, ...rest } = driverWithPosition(d);
  return rest;
};

const withRelations = (b) => ({
  ...b,
  driver: publicDriver(db.drivers.find((d) => d.id === b.driver_id)),
  rating: db.ratings.find((r) => r.booking_id === b.id) || null,
});

// Turns a typed address into nearby coordinates (stand-in for a geocoding API).
const fakeGeocode = (address = '') => {
  let h = 0;
  for (let i = 0; i < address.length; i++) h = (h * 31 + address.charCodeAt(i)) | 0;
  const angle = (Math.abs(h) % 360) * (Math.PI / 180);
  const km = 2 + (Math.abs(h >> 8) % 90) / 10; // 2–11 km away
  return {
    lat: db.origin.latitude + (km / 111) * Math.cos(angle),
    lng: db.origin.longitude + (km / 111) * Math.sin(angle),
  };
};

const resolvePoint = (address, lat, lng) =>
  lat != null && lng != null ? { lat, lng } : fakeGeocode(address.trim().toLowerCase());


// ───────────────────────── users ─────────────────────────
export const getProfile = (firebaseUser) => {
  if (!db.user && firebaseUser) {
    db.user = {
      id: firebaseUser.uid,
      name: firebaseUser.displayName || '',
      phone: firebaseUser.phoneNumber || '',
      email: firebaseUser.email || '',
      profile_image: null,
      created_at: now(),
    };
  }
  return delay(db.user ? clone(db.user) : null);
};

export const saveProfile = (firebaseUser, { name, email, phone }) => {
  const isNew = !db.user || !db.user.name;
  db.user = {
    ...(db.user || {
      id: firebaseUser?.uid || 'local-user',
      profile_image: null,
      created_at: now(),
    }),
    phone: phone || db.user?.phone || '',
    name,
    email: email || db.user?.email || '',
  };
  if (isNew) notify(`Welcome to MyDriver, ${name.split(' ')[0]}! Book your first driver from the Home tab.`, 'Info');
  emit();
  return delay(clone(db.user));
};

export const clearSession = () => {
  db.user = null;
  emit();
};

// ───────────────────────── drivers ─────────────────────────
export const setOrigin = (latitude, longitude) => {
  if (latitude != null && longitude != null) db.origin = { latitude, longitude };
};

export const getNearbyDrivers = ({ latitude, longitude, vehicle_type } = {}) => {
  setOrigin(latitude, longitude);
  const list = db.drivers
    .filter((d) => d.is_verified && d.availability_status === 'Online')
    .filter((d) => !vehicle_type || d.vehicle_type === vehicle_type)
    .map(publicDriver)
    .map((d) => ({
      ...d,
      distance_km: haversineKm(db.origin.latitude, db.origin.longitude, d.current_lat, d.current_lng),
    }))
    .sort((a, b) => a.distance_km - b.distance_km);
  return delay(list);
};

// ───────────────────────── bookings ─────────────────────────
// Round trip, charged by the hour: base fare + hourly rate × hours.
export const estimateFare = ({ vehicle_type, duration_hours = DEFAULT_DURATION }) =>
  delay({ duration_hours, fare_amount: calcFare(vehicle_type, duration_hours) }, 150);

export const getBookings = () =>
  delay(
    db.bookings
      .slice()
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map(withRelations)
      .map(clone)
  );

export const getBooking = (id) => {
  const b = db.bookings.find((x) => x.id === id);
  return delay(b ? clone(withRelations(b)) : null);
};

export const createBooking = async (payload) => {
  const p = resolvePoint(payload.pickup_address, payload.pickup_lat, payload.pickup_lng);
  const duration_hours = payload.duration_hours || DEFAULT_DURATION;
  const { fare_amount } = await estimateFare({ vehicle_type: payload.vehicle_type, duration_hours });

  const booking = {
    id: `BK${++db.seq.booking}`,
    user_id: db.user?.id ?? null,
    driver_id: null,
    pickup_address: payload.pickup_address,
    pickup_lat: p.lat,
    pickup_lng: p.lng,
    // Round trip: the driver ends the trip where it started.
    drop_address: payload.pickup_address,
    drop_lat: p.lat,
    drop_lng: p.lng,
    scheduled_time: payload.scheduled_time,
    duration_hours,
    vehicle_type: payload.vehicle_type,
    status: 'Pending',
    fare_amount,
    payment_method: payload.payment_method,
    payment_status: 'Unpaid',
    created_at: now(),
  };
  db.bookings.push(booking);
  emit();
  simulateTrip(booking.id);
  return clone(withRelations(booking));
};

export const cancelBooking = (id) => {
  const b = db.bookings.find((x) => x.id === id);
  if (!b) return Promise.reject(new Error('Booking not found'));
  if (!['Pending', 'Accepted'].includes(b.status)) {
    return Promise.reject(new Error('This booking can no longer be cancelled.'));
  }
  b.status = 'Cancelled';
  notify(`Your booking ${b.id} has been cancelled.`, 'Alert', b.driver_id);
  emit();
  return delay(clone(withRelations(b)));
};

// Simulates: Pending → Accepted (driver assigned) → Ongoing → Completed.
// Bookings scheduled more than 15 minutes ahead stop at Accepted.
const simulateTrip = (id) => {
  const get = () => db.bookings.find((x) => x.id === id);
  const s = SIMULATION;

  setTimeout(() => {
    const b = get();
    if (!b || b.status !== 'Pending') return;
    const busy = new Set(db.bookings.filter((x) => ['Accepted', 'Ongoing'].includes(x.status)).map((x) => x.driver_id));
    const pool = db.drivers.filter((d) => d.is_verified && d.availability_status === 'Online' && !busy.has(d.id));
    const driver = pool.find((d) => d.vehicle_type === b.vehicle_type) || pool[0];
    if (!driver) {
      notify(`No drivers are free right now for ${b.id}. We'll keep looking.`, 'Alert');
      emit();
      return;
    }
    b.driver_id = driver.id;
    b.status = 'Accepted';
    notify(`${driver.name} accepted your booking ${b.id}.`, 'Info', driver.id);
    emit();

    const isSoon = new Date(b.scheduled_time).getTime() - Date.now() < 15 * 60 * 1000;
    if (!isSoon) return;

    setTimeout(() => {
      const b2 = get();
      if (!b2 || b2.status !== 'Accepted') return;
      b2.status = 'Ongoing';
      notify(`Your trip ${b2.id} has started. Have a safe ride!`, 'Info', b2.driver_id);
      emit();

      setTimeout(() => {
        const b3 = get();
        if (!b3 || b3.status !== 'Ongoing') return;
        b3.status = 'Completed';
        notify(`Trip ${b3.id} completed. Please pay ₹${b3.fare_amount} and rate your driver.`, 'Reminder', b3.driver_id);
        emit();
      }, s.completeAfter * 1000);
    }, s.startAfter * 1000);
  }, s.acceptAfter * 1000);
};

// ───────────────────────── payments ─────────────────────────
export const payBooking = (id) => {
  const b = db.bookings.find((x) => x.id === id);
  if (!b) return Promise.reject(new Error('Booking not found'));
  if (b.payment_status === 'Paid') return delay(clone(withRelations(b)));
  db.payments.unshift({
    id: db.seq.payment++,
    booking_id: b.id,
    user_id: b.user_id,
    amount: b.fare_amount,
    payment_method: b.payment_method,
    status: 'Paid',
    payment_date: now(),
  });
  b.payment_status = 'Paid';
  notify(`Payment of ₹${b.fare_amount} for ${b.id} received. Thank you!`, 'Info');
  emit();
  return delay(clone(withRelations(b)), 600);
};

export const getPayments = () => delay(clone(db.payments));

// ───────────────────────── ratings ─────────────────────────
export const rateBooking = (id, { stars, comment }) => {
  const b = db.bookings.find((x) => x.id === id);
  if (!b) return Promise.reject(new Error('Booking not found'));
  if (db.ratings.some((r) => r.booking_id === id)) return Promise.reject(new Error('You have already rated this trip.'));
  db.ratings.push({
    id: db.seq.rating++,
    booking_id: b.id,
    user_id: b.user_id,
    driver_id: b.driver_id,
    stars,
    comment,
    created_at: now(),
  });
  const driver = db.drivers.find((d) => d.id === b.driver_id);
  if (driver) {
    const all = db.ratings.filter((r) => r.driver_id === driver.id).map((r) => r.stars);
    driver.rating = Math.round(((driver.rating * 10 + all.reduce((x, y) => x + y, 0)) / (10 + all.length)) * 10) / 10;
  }
  emit();
  return delay(clone(withRelations(b)));
};

// ───────────────────────── notifications ─────────────────────────
export const getNotifications = () => delay(clone(db.notifications));

export const markNotificationRead = (id) => {
  db.notifications.forEach((n) => {
    if (id == null || n.id === id) n.is_read = true;
  });
  emit();
  return delay(true, 50);
};

// ───────────────────── permanent drivers (monthly hire) ─────────────────────
// Drivers who want a full-time job. A user sends a hire request with a monthly
// offer; the driver then accepts or declines it (simulated below).
const hireWithDriver = (h) => ({ ...h, driver: publicDriver(db.drivers.find((d) => d.id === h.driver_id)) });

export const getPermanentDrivers = ({ latitude, longitude, vehicle_type } = {}) => {
  setOrigin(latitude, longitude);
  const list = db.drivers
    .filter((d) => d.is_verified && d.open_to_permanent)
    .filter((d) => !vehicle_type || d.vehicle_type === vehicle_type)
    .map(publicDriver)
    .map((d) => ({
      ...d,
      distance_km: haversineKm(db.origin.latitude, db.origin.longitude, d.current_lat, d.current_lng),
    }))
    .sort((a, b) => b.rating - a.rating);
  return delay(list);
};

export const getHireRequests = () =>
  delay(
    db.hires
      .slice()
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map(hireWithDriver)
      .map(clone)
  );

export const createHireRequest = (payload) => {
  const driver = db.drivers.find((d) => d.id === payload.driver_id);
  if (!driver || !driver.open_to_permanent) {
    return Promise.reject(new Error('This driver is no longer available for a permanent job.'));
  }
  if (db.hires.some((h) => h.driver_id === driver.id && h.status === 'Accepted')) {
    return Promise.reject(new Error('This driver has already been hired.'));
  }
  if (db.hires.some((h) => h.driver_id === driver.id && h.status === 'Requested')) {
    return Promise.reject(new Error('You already have a pending request for this driver.'));
  }
  const hire = {
    id: `HR${++db.seq.hire}`,
    user_id: db.user?.id ?? null,
    driver_id: driver.id,
    vehicle_type: driver.vehicle_type,
    monthly_salary: payload.monthly_salary,
    shift: payload.shift,
    start_date: payload.start_date,
    work_location: payload.work_location,
    notes: payload.notes || '',
    status: 'Requested',
    created_at: now(),
  };
  db.hires.push(hire);
  emit();
  simulateHire(hire.id);
  return delay(clone(hireWithDriver(hire)));
};

export const cancelHireRequest = (id) => {
  const h = db.hires.find((x) => x.id === id);
  if (!h) return Promise.reject(new Error('Request not found'));
  if (h.status !== 'Requested') return Promise.reject(new Error('This request can no longer be cancelled.'));
  h.status = 'Cancelled';
  emit();
  return delay(clone(hireWithDriver(h)));
};

// The driver accepts when the offer meets their expected salary, otherwise declines.
const simulateHire = (id) => {
  setTimeout(() => {
    const h = db.hires.find((x) => x.id === id);
    if (!h || h.status !== 'Requested') return;
    const driver = db.drivers.find((d) => d.id === h.driver_id);
    if (h.monthly_salary >= driver.expected_salary) {
      h.status = 'Accepted';
      driver.open_to_permanent = false; // hired, so no longer in the list
      notify(`${driver.name} accepted your permanent job offer (${h.id}). They will join on the start date.`, 'Info', driver.id);
    } else {
      h.status = 'Declined';
      notify(`${driver.name} declined your offer (${h.id}). They expect about ₹${driver.expected_salary}/month.`, 'Alert', driver.id);
    }
    emit();
  }, SIMULATION.acceptAfter * 1500);
};
