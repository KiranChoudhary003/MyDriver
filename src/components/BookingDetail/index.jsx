import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import api from '../../services/api';
import { useApp } from '../../context/AppContext';
import { colors, statusColors } from '../../theme';
import { getVehicle } from '../../utils/constants';
import { formatCurrency, formatDateTime, formatTime, initials } from '../../utils/format';
import { AppButton, Avatar, Card, Screen, Stars, StatusBadge, TripLocation } from '../common';

const HERO = {
  Pending: { icon: 'account-search', title: 'Finding you a driver', text: 'We are matching you with a verified driver nearby.' },
  Accepted: { icon: 'account-check', title: 'Driver assigned', text: 'Your driver will reach the pickup point on time.' },
  Ongoing: { icon: 'steering', title: 'Ride in progress', text: 'Sit back and relax. Have a safe trip!' },
  Completed: { icon: 'flag-checkered', title: 'Trip completed', text: 'Thanks for riding with MyDriver.' },
  Cancelled: { icon: 'close-circle-outline', title: 'Booking cancelled', text: 'This booking was cancelled.' },
};

const STEPS = ['Requested', 'Driver assigned', 'On trip', 'Completed'];
const STEP_INDEX = { Pending: 0, Accepted: 1, Ongoing: 2, Completed: 3 };

const BookingDetail = ({ route, navigation }) => {
  const { id } = route.params;
  const { bookings, refresh } = useApp();
  const fromContext = bookings.find((b) => b.id === id);
  const [fetched, setFetched] = useState(null);
  const [busy, setBusy] = useState(null); // 'cancel' | 'pay'

  // Use the live copy from context; fall back to fetching it once.
  useEffect(() => {
    if (!fromContext) {
      api.getBooking(id).then(setFetched).catch(() => setFetched(null));
    }
  }, [id, fromContext]);

  const booking = fromContext || fetched;

  if (!booking) {
    return (
      <Screen title="Booking">
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  const hero = HERO[booking.status] || HERO.Pending;
  const color = statusColors[booking.status] || colors.primary;
  const step = STEP_INDEX[booking.status];
  const vehicle = getVehicle(booking.vehicle_type);
  const canCancel = ['Pending', 'Accepted'].includes(booking.status);
  const canPay = booking.status === 'Completed' && booking.payment_status !== 'Paid';
  const canRate = booking.status === 'Completed' && !booking.rating && booking.driver;

  const cancel = () => {
    Alert.alert('Cancel booking?', 'Are you sure you want to cancel this booking?', [
      { text: 'Keep booking', style: 'cancel' },
      {
        text: 'Cancel booking',
        style: 'destructive',
        onPress: async () => {
          setBusy('cancel');
          try {
            await api.cancelBooking(booking.id);
            await refresh();
          } catch (e) {
            Alert.alert('Could not cancel', e.message);
          } finally {
            setBusy(null);
          }
        },
      },
    ]);
  };

  const pay = async () => {
    setBusy('pay');
    try {
      await api.payBooking(booking.id);
      await refresh();
      Alert.alert('Payment successful', `${formatCurrency(booking.fare_amount)} paid via ${booking.payment_method}.`);
    } catch (e) {
      Alert.alert('Payment failed', e.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen title={`Booking ${booking.id}`}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Status */}
        <Card style={[styles.hero, { borderTopColor: color }]}>
          <View style={[styles.heroIcon, { backgroundColor: `${color}1f` }]}>
            {booking.status === 'Pending' ? (
              <ActivityIndicator color={color} />
            ) : (
              <Icon name={hero.icon} size={30} color={color} />
            )}
          </View>
          <Text style={styles.heroTitle}>{hero.title}</Text>
          <Text style={styles.heroText}>{hero.text}</Text>

          {step != null && (
            <View style={styles.steps}>
              {STEPS.map((label, i) => (
                <View key={label} style={styles.step}>
                  <View style={[styles.stepDot, i <= step && { backgroundColor: color, borderColor: color }]}>
                    {i <= step ? <Icon name="check" size={12} color={colors.white} /> : null}
                  </View>
                  <Text style={[styles.stepText, i <= step && { color: colors.text, fontWeight: '700' }]}>{label}</Text>
                </View>
              ))}
            </View>
          )}
        </Card>

        {/* Driver */}
        {booking.driver && (
          <Card>
            <Text style={styles.cardLabel}>Your driver</Text>
            <View style={styles.row}>
              <Avatar label={initials(booking.driver.name)} size={52} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <View style={styles.row}>
                  <Text style={styles.driverName}>{booking.driver.name}</Text>
                  {booking.driver.is_verified && (
                    <Icon name="check-decagram" size={16} color={colors.info} style={{ marginLeft: 4 }} />
                  )}
                </View>
                <View style={[styles.row, { marginTop: 2 }]}>
                  <Stars value={booking.driver.rating} size={13} />
                  <Text style={styles.meta}> {Number(booking.driver.rating).toFixed(1)}</Text>
                </View>
                <Text style={styles.meta}>
                  {booking.driver.vehicle_type} · {booking.driver.experience_years} yrs experience
                </Text>
              </View>
              {['Accepted', 'Ongoing'].includes(booking.status) && (
                <TouchableOpacity
                  style={styles.callBtn}
                  onPress={() => Linking.openURL(`tel:${booking.driver.phone}`)}
                  accessibilityLabel={`Call ${booking.driver.name}`}
                >
                  <Icon name="phone" size={22} color={colors.white} />
                </TouchableOpacity>
              )}
            </View>
          </Card>
        )}

        {/* Trip */}
        <Card>
          <Text style={styles.cardLabel}>Trip</Text>
          <TripLocation booking={booking} />
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Icon name="calendar-clock" size={18} color={colors.muted} />
            <Text style={styles.infoText}>{formatDateTime(booking.scheduled_time)}</Text>
          </View>
          {booking.duration_hours ? (
            <View style={styles.infoRow}>
              <Icon name="timer-outline" size={18} color={colors.muted} />
              <Text style={styles.infoText}>
                {booking.duration_hours} hrs · until{' '}
                {formatTime(new Date(new Date(booking.scheduled_time).getTime() + booking.duration_hours * 3600 * 1000))}
              </Text>
            </View>
          ) : null}
          <View style={styles.infoRow}>
            <Icon name={vehicle.icon} size={18} color={colors.muted} />
            <Text style={styles.infoText}>{vehicle.key}</Text>
          </View>
        </Card>

        {/* Payment */}
        <Card>
          <Text style={styles.cardLabel}>Payment</Text>
          <View style={styles.payRow}>
            <Text style={styles.meta}>Fare</Text>
            <Text style={styles.fare}>{formatCurrency(booking.fare_amount)}</Text>
          </View>
          <View style={styles.payRow}>
            <Text style={styles.meta}>Method</Text>
            <Text style={styles.payValue}>{booking.payment_method}</Text>
          </View>
          <View style={styles.payRow}>
            <Text style={styles.meta}>Status</Text>
            <StatusBadge status={booking.payment_status} type="payment" />
          </View>
        </Card>

        {/* Rating */}
        {booking.rating && (
          <Card>
            <Text style={styles.cardLabel}>Your rating</Text>
            <Stars value={booking.rating.stars} size={22} />
            {booking.rating.comment ? <Text style={[styles.meta, { marginTop: 8 }]}>"{booking.rating.comment}"</Text> : null}
          </Card>
        )}

        <View style={{ gap: 10, marginTop: 4 }}>
          {canPay && (
            <AppButton
              title={`Pay ${formatCurrency(booking.fare_amount)} · ${booking.payment_method}`}
              icon="cash-check"
              variant="success"
              onPress={pay}
              loading={busy === 'pay'}
            />
          )}
          {canRate && (
            <AppButton
              title="Rate your driver"
              icon="star-outline"
              variant={canPay ? 'outline' : 'primary'}
              onPress={() => navigation.navigate('RateDriver', { id: booking.id })}
            />
          )}
          {canCancel && (
            <AppButton title="Cancel booking" variant="outline" onPress={cancel} loading={busy === 'cancel'} />
          )}
          {['Completed', 'Cancelled'].includes(booking.status) && (
            <AppButton
              title="Book again"
              icon="refresh"
              variant="outline"
              onPress={() => navigation.navigate('BookRide', { vehicleType: booking.vehicle_type })}
            />
          )}
        </View>
      </ScrollView>
    </Screen>
  );
};

export default BookingDetail;

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  hero: { alignItems: 'center', borderTopWidth: 4, paddingVertical: 20 },
  heroIcon: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  heroTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  heroText: { fontSize: 14, color: colors.muted, marginTop: 4, textAlign: 'center' },
  steps: { flexDirection: 'row', marginTop: 20, alignSelf: 'stretch', justifyContent: 'space-between' },
  step: { alignItems: 'center', flex: 1 },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepText: { fontSize: 11, color: colors.muted, marginTop: 6, textAlign: 'center' },
  cardLabel: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', marginBottom: 12, letterSpacing: 0.5 },
  driverName: { fontSize: 17, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  callBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.success, justifyContent: 'center', alignItems: 'center' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 3 },
  infoText: { fontSize: 14, color: colors.text, marginLeft: 10 },
  payRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5 },
  fare: { fontSize: 20, fontWeight: '800', color: colors.text },
  payValue: { fontSize: 14, fontWeight: '600', color: colors.text },
});
