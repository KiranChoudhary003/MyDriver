// Small building blocks shared by every screen.
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, paymentColors, shadow, statusColors } from '../../theme';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { getVehicle } from '../../utils/constants';

// Full-screen page with a back arrow and title (for screens outside the tab bar).
export const Screen = ({ title, right, children, style }) => {
  const navigation = useNavigation();
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.screenHeader}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel="Go back"
        >
          <Icon name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.screenTitle} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.headerRight}>{right}</View>
      </View>
      <View style={[{ flex: 1 }, style]}>{children}</View>
    </SafeAreaView>
  );
};

export const AppButton = ({ title, onPress, loading, disabled, variant = 'primary', icon, style }) => {
  const isOutline = variant === 'outline';
  const bg = variant === 'danger' ? colors.danger : variant === 'success' ? colors.success : colors.primary;
  const fg = isOutline ? colors.primary : colors.white;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      style={[
        styles.button,
        isOutline ? styles.buttonOutline : { backgroundColor: bg },
        (disabled || loading) && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={20} color={fg} style={{ marginRight: 8 }} /> : null}
          <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

export const Card = ({ children, style }) => <View style={[styles.card, style]}>{children}</View>;

export const SectionTitle = ({ children, action, onAction }) => (
  <View style={styles.sectionRow}>
    <Text style={styles.sectionTitle}>{children}</Text>
    {action ? (
      <TouchableOpacity onPress={onAction}>
        <Text style={styles.sectionAction}>{action}</Text>
      </TouchableOpacity>
    ) : null}
  </View>
);

export const Chip = ({ label, icon, selected, onPress, style }) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.8}
    style={[styles.chip, selected && styles.chipSelected, style]}
    accessibilityState={{ selected: !!selected }}
  >
    {icon ? (
      <Icon name={icon} size={18} color={selected ? colors.white : colors.primary} style={{ marginRight: 6 }} />
    ) : null}
    <Text style={[styles.chipText, selected && { color: colors.white }]}>{label}</Text>
  </TouchableOpacity>
);

export const StatusBadge = ({ status, type = 'booking' }) => {
  const color = (type === 'payment' ? paymentColors : statusColors)[status] || colors.muted;
  return (
    <View style={[styles.badge, { backgroundColor: `${color}1f` }]}>
      <Text style={[styles.badgeText, { color }]}>{status}</Text>
    </View>
  );
};

export const Stars = ({ value = 0, size = 16, onChange }) => (
  <View style={styles.row}>
    {[1, 2, 3, 4, 5].map((n) => {
      const name = value >= n ? 'star' : value >= n - 0.5 ? 'star-half-full' : 'star-outline';
      const star = <Icon name={name} size={size} color={colors.star} />;
      return onChange ? (
        <TouchableOpacity key={n} onPress={() => onChange(n)} style={{ padding: 4 }} accessibilityLabel={`${n} star`}>
          {star}
        </TouchableOpacity>
      ) : (
        <View key={n}>{star}</View>
      );
    })}
  </View>
);

export const EmptyState = ({ icon, title, message, action, onAction }) => (
  <View style={styles.empty}>
    <View style={styles.emptyIcon}>
      <Icon name={icon} size={36} color={colors.primary} />
    </View>
    <Text style={styles.emptyTitle}>{title}</Text>
    {message ? <Text style={styles.emptyMessage}>{message}</Text> : null}
    {action ? <AppButton title={action} onPress={onAction} style={{ marginTop: 16, alignSelf: 'stretch' }} /> : null}
  </View>
);

// Pickup → drop with dots and a connecting line.
export const RouteView = ({ pickup, drop }) => (
  <View style={styles.row}>
    <View style={styles.routeRail}>
      <View style={[styles.dot, { backgroundColor: colors.success }]} />
      <View style={styles.rail} />
      <View style={[styles.dot, { backgroundColor: colors.danger }]} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.routeText} numberOfLines={2}>{pickup}</Text>
      <View style={{ height: 14 }} />
      <Text style={styles.routeText} numberOfLines={2}>{drop}</Text>
    </View>
  </View>
);

// Round-trip location: one point where the driver starts and ends.
export const TripLocation = ({ booking }) => {
  const isRoundTrip = !booking.drop_address || booking.drop_address === booking.pickup_address;
  if (!isRoundTrip) return <RouteView pickup={booking.pickup_address} drop={booking.drop_address} />;
  return (
    <View style={styles.row}>
      <Icon name="map-marker-radius" size={20} color={colors.success} style={{ marginRight: 10 }} />
      <View style={{ flex: 1 }}>
        <Text style={styles.routeText} numberOfLines={2}>{booking.pickup_address}</Text>
        <Text style={styles.cardSub}>
          Round trip{booking.duration_hours ? ` · ${booking.duration_hours} hrs` : ''}
        </Text>
      </View>
    </View>
  );
};

export const BookingCard = ({ booking, onPress }) => {
  const vehicle = getVehicle(booking.vehicle_type);
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress}>
      <Card>
        <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 12 }]}>
          <View style={styles.row}>
            <View style={styles.iconCircle}>
              <Icon name={vehicle.icon} size={20} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.cardTitle}>{booking.driver?.name || 'Finding driver…'}</Text>
              <Text style={styles.cardSub}>{formatDateTime(booking.scheduled_time)}</Text>
            </View>
          </View>
          <StatusBadge status={booking.status} />
        </View>
        <TripLocation booking={booking} />
        <View style={[styles.row, styles.cardFooter]}>
          <Text style={styles.cardSub}>
            {booking.id} · {booking.payment_method}
          </Text>
          <Text style={styles.fare}>{formatCurrency(booking.fare_amount)}</Text>
        </View>
      </Card>
    </TouchableOpacity>
  );
};

export const Avatar = ({ label, size = 48, color = colors.primary }) => (
  <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: `${color}22` }]}>
    <Text style={{ color, fontWeight: '700', fontSize: size * 0.36 }}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  screen: { flex: 1, backgroundColor: colors.background },
  screenHeader: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    backgroundColor: colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  backBtn: { padding: 6 },
  screenTitle: { flex: 1, fontSize: 18, fontWeight: '700', color: colors.text, marginLeft: 8 },
  headerRight: { minWidth: 32, alignItems: 'flex-end' },
  button: {
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  buttonOutline: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.white },
  buttonText: { fontSize: 16, fontWeight: '700' },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 16, marginBottom: 12, ...shadow },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  sectionAction: { fontSize: 14, fontWeight: '600', color: colors.info },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    marginRight: 8,
    marginBottom: 8,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  empty: { alignItems: 'center', padding: 32 },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.soft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: colors.text, textAlign: 'center' },
  emptyMessage: { fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  routeRail: { alignItems: 'center', marginRight: 12, alignSelf: 'stretch', paddingVertical: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  rail: { width: 2, flex: 1, backgroundColor: colors.border, marginVertical: 3, minHeight: 14 },
  routeText: { fontSize: 14, color: colors.text },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.soft,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  cardSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  cardFooter: {
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  fare: { fontSize: 16, fontWeight: '800', color: colors.text },
  avatar: { justifyContent: 'center', alignItems: 'center' },
});
