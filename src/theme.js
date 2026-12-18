// Shared colours, matched to the existing MyDriver screens and the admin panel.
export const colors = {
  primary: '#34495e',
  primaryDark: '#22313f',
  navy: '#003366',
  soft: '#e8effc',
  background: '#f4f6fa',
  card: '#ffffff',
  text: '#1f2d3d',
  muted: '#7f8c8d',
  border: '#e1e6ef',
  success: '#2ecc71',
  info: '#3498db',
  warning: '#f39c12',
  danger: '#e74c3c',
  star: '#f5b301',
  white: '#ffffff',
};

// Booking status → colour (same colours the admin panel uses).
export const statusColors = {
  Pending: colors.warning,
  Accepted: colors.info,
  Ongoing: colors.info,
  Completed: colors.success,
  Cancelled: colors.danger,
  Requested: colors.warning,
  Declined: colors.danger,
};

export const paymentColors = {
  Paid: colors.success,
  Unpaid: '#e67e22',
  Pending: colors.warning,
  Failed: colors.danger,
};

export const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
};
