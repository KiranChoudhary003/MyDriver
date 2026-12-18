// Vehicle types are the same ones used in the admin panel's Driver Management.
// Every booking is a round trip: the driver starts and ends at the same point,
// so fares are charged by the hour.
export const VEHICLE_TYPES = [
  {
    key: 'Two Wheeler',
    icon: 'motorbike',
    description: 'Driver for your bike or scooter',
    baseFare: 49,
    perHour: 79,
  },
  {
    key: 'Four Wheeler',
    icon: 'car-side',
    description: 'A driver for your own car',
    baseFare: 99,
    perHour: 149,
  },
  {
    key: 'Taxi',
    icon: 'taxi',
    description: 'Driver with a taxi, hourly',
    baseFare: 99,
    perHour: 199,
  },
  {
    key: 'Truck',
    icon: 'truck',
    description: 'Licensed drivers for goods & moving',
    baseFare: 199,
    perHour: 299,
  },
];

// Hour packages the user can book.
export const DURATIONS = [2, 4, 6, 8, 12];
export const DEFAULT_DURATION = 4;

// Same payment methods as the admin panel's Payments screen.
export const PAYMENT_METHODS = [
  { key: 'Cash', icon: 'cash' },
  { key: 'UPI', icon: 'qrcode-scan' },
  { key: 'Card', icon: 'credit-card-outline' },
];

export const ACTIVE_STATUSES = ['Pending', 'Accepted', 'Ongoing'];

// Used when the phone's location isn't available yet.
export const DEFAULT_CENTER = { lat: 26.9124, lng: 75.7873 }; // Jaipur

export const getVehicle = (key) =>
  VEHICLE_TYPES.find((v) => v.key === key) || VEHICLE_TYPES[1];

export const calcFare = (vehicleType, hours) => {
  const v = getVehicle(vehicleType);
  return v.baseFare + v.perHour * hours;
};

export const LOWEST_FARE = Math.min(...VEHICLE_TYPES.map((v) => v.baseFare + v.perHour * DURATIONS[0]));

// Permanent (monthly) hire.
export const SHIFTS = [
  { key: 'Day', label: 'Day shift', hint: '8 AM – 6 PM' },
  { key: 'Night', label: 'Night shift', hint: '6 PM – 6 AM' },
  { key: 'Flexible', label: 'Flexible', hint: 'As needed' },
];
export const START_OPTIONS = [
  { label: 'In 3 days', days: 3 },
  { label: 'In 1 week', days: 7 },
  { label: 'In 2 weeks', days: 14 },
  { label: 'In 1 month', days: 30 },
];
export const SALARY_STEP = 1000;
export const MIN_SALARY = 8000;
