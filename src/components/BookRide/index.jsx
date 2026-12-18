import React, { useContext, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { LocationContext } from '../LocationContext/LocationContext';
import api from '../../services/api';
import { openMapPicker } from '../../services/mapPicker';
import { colors } from '../../theme';
import { DEFAULT_DURATION, DURATIONS, PAYMENT_METHODS, VEHICLE_TYPES, getVehicle } from '../../utils/constants';
import { formatCurrency, formatDateTime, formatTime, getScheduleDays, getTimeSlots } from '../../utils/format';
import { useApp } from '../../context/AppContext';
import { AppButton, Card, Chip, Screen } from '../common';

const CURRENT_LOCATION = 'Current location';

// Every booking is a round trip: the driver starts and ends at the same point,
// and the fare is charged by the hour.
const BookRide = ({ navigation, route }) => {
  const { location } = useContext(LocationContext);
  const { refresh } = useApp();
  const hasGps = location?.latitude != null && location?.longitude != null;

  // Pickup & return point: 'gps' (current location) or 'custom' (typed or picked on the map).
  const [mode, setMode] = useState(hasGps ? 'gps' : 'custom');
  const [placeText, setPlaceText] = useState('');
  const [placePoint, setPlacePoint] = useState(null); // { lat, lng } when chosen on the map

  const [vehicleType, setVehicleType] = useState(route?.params?.vehicleType || 'Four Wheeler');
  const [duration, setDuration] = useState(DEFAULT_DURATION);
  const [when, setWhen] = useState('now'); // 'now' | 'later'
  const days = useMemo(() => getScheduleDays(), []);
  const [dayKey, setDayKey] = useState(days[0].key);
  const [slot, setSlot] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [estimate, setEstimate] = useState(null);
  const [estimating, setEstimating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const day = days.find((d) => d.key === dayKey) || days[0];
  const slots = useMemo(() => getTimeSlots(day.date), [day]);
  const ready = mode === 'gps' ? hasGps : placeText.trim().length >= 3;
  const vehicle = getVehicle(vehicleType);

  useEffect(() => {
    let cancelled = false;
    setEstimating(true);
    api
      .estimateFare({ vehicle_type: vehicleType, duration_hours: duration })
      .then((res) => !cancelled && setEstimate(res))
      .catch(() => !cancelled && setEstimate(null))
      .finally(() => !cancelled && setEstimating(false));
    return () => {
      cancelled = true;
    };
  }, [vehicleType, duration]);

  const openMap = () =>
    openMapPicker(
      navigation,
      {
        title: 'Pickup & return point',
        initial:
          mode === 'custom' && placePoint
            ? { ...placePoint, address: placeText }
            : hasGps
            ? { lat: location.latitude, lng: location.longitude }
            : undefined,
      },
      (place) => {
        setMode('custom');
        setPlaceText(place.address);
        setPlacePoint({ lat: place.lat, lng: place.lng });
      }
    );

  const buildPlace = () => {
    if (mode === 'gps') {
      return {
        address: `${CURRENT_LOCATION} (${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)})`,
        lat: location.latitude,
        lng: location.longitude,
      };
    }
    return { address: placeText.trim(), lat: placePoint?.lat ?? null, lng: placePoint?.lng ?? null };
  };

  const startTime = when === 'now' ? new Date() : slot;
  const endTime = startTime ? new Date(startTime.getTime() + duration * 3600 * 1000) : null;

  const submit = async () => {
    if (!ready) {
      Alert.alert('Location missing', 'Please choose where the driver should pick you up.');
      return;
    }
    if (when === 'later' && !slot) {
      Alert.alert('Pick a time', 'Please choose a time for your scheduled booking.');
      return;
    }
    setSubmitting(true);
    try {
      const place = buildPlace();
      const booking = await api.createBooking({
        pickup_address: place.address,
        pickup_lat: place.lat,
        pickup_lng: place.lng,
        // Round trip: the trip ends where it starts.
        drop_address: place.address,
        drop_lat: place.lat,
        drop_lng: place.lng,
        scheduled_time: (when === 'now' ? new Date() : slot).toISOString(),
        duration_hours: duration,
        vehicle_type: vehicleType,
        payment_method: paymentMethod,
      });
      await refresh();
      navigation.replace('BookingDetail', { id: booking.id, justBooked: true });
    } catch (e) {
      Alert.alert('Booking failed', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen title="Book a driver">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {/* Pickup & return point */}
          <Card>
            <View style={styles.cardHead}>
              <Icon name="map-marker-radius" size={20} color={colors.success} />
              <Text style={styles.cardTitle}>Pickup & return point</Text>
            </View>
            <View style={styles.inputRow}>
              {mode === 'gps' ? (
                <Text style={[styles.input, styles.gpsText]} numberOfLines={1}>
                  {CURRENT_LOCATION}
                </Text>
              ) : (
                <TextInput
                  value={placeText}
                  onChangeText={(t) => {
                    setPlaceText(t);
                    setPlacePoint(null); // typed by hand, so no exact map point
                  }}
                  placeholder="Type an address or pick on map"
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                />
              )}
              {hasGps && mode === 'custom' && (
                <TouchableOpacity
                  onPress={() => setMode('gps')}
                  style={styles.iconBtn}
                  accessibilityLabel="Use current location"
                >
                  <Icon name="crosshairs-gps" size={20} color={colors.primary} />
                </TouchableOpacity>
              )}
              {mode === 'gps' && (
                <TouchableOpacity
                  onPress={() => setMode('custom')}
                  style={styles.iconBtn}
                  accessibilityLabel="Type an address"
                >
                  <Icon name="pencil-outline" size={20} color={colors.primary} />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity style={styles.mapBtn} onPress={openMap} accessibilityLabel="Choose on map">
              <Icon name="map-search-outline" size={20} color={colors.primary} />
              <Text style={styles.mapBtnText}>Choose on map</Text>
              {placePoint ? <Icon name="check-circle" size={18} color={colors.success} style={{ marginLeft: 6 }} /> : null}
            </TouchableOpacity>
            <View style={styles.roundTrip}>
              <Icon name="swap-horizontal" size={16} color={colors.muted} />
              <Text style={styles.hint}>Round trip — your driver starts and ends the trip here.</Text>
            </View>
          </Card>

          {/* Vehicle */}
          <Text style={styles.label}>Service</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 4 }}>
            {VEHICLE_TYPES.map((v) => {
              const selected = v.key === vehicleType;
              return (
                <TouchableOpacity
                  key={v.key}
                  onPress={() => setVehicleType(v.key)}
                  style={[styles.vehicle, selected && styles.vehicleSelected]}
                  accessibilityState={{ selected }}
                >
                  <Icon name={v.icon} size={28} color={selected ? colors.white : colors.primary} />
                  <Text style={[styles.vehicleText, selected && { color: colors.white }]}>{v.key}</Text>
                  <Text style={[styles.vehicleFare, selected && { color: colors.soft }]}>
                    {formatCurrency(v.perHour)}/hr
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Hours */}
          <Text style={styles.label}>How long do you need the driver?</Text>
          <View style={styles.wrap}>
            {DURATIONS.map((h) => (
              <Chip key={h} label={`${h} hrs`} selected={duration === h} onPress={() => setDuration(h)} />
            ))}
          </View>

          {/* When */}
          <Text style={styles.label}>When</Text>
          <View style={styles.wrap}>
            <Chip label="Now" icon="lightning-bolt" selected={when === 'now'} onPress={() => setWhen('now')} />
            <Chip label="Schedule" icon="calendar-clock" selected={when === 'later'} onPress={() => setWhen('later')} />
          </View>
          {when === 'later' && (
            <Card style={{ paddingBottom: 8 }}>
              <View style={styles.wrap}>
                {days.map((d) => (
                  <Chip
                    key={d.key}
                    label={d.label}
                    selected={d.key === dayKey}
                    onPress={() => {
                      setDayKey(d.key);
                      setSlot(null);
                    }}
                  />
                ))}
              </View>
              {slots.length === 0 ? (
                <Text style={styles.muted}>No more slots today — pick another day.</Text>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {slots.map((s) => (
                    <Chip
                      key={s.getTime()}
                      label={formatTime(s)}
                      selected={slot?.getTime() === s.getTime()}
                      onPress={() => setSlot(s)}
                    />
                  ))}
                </ScrollView>
              )}
            </Card>
          )}

          {/* Payment */}
          <Text style={styles.label}>Payment</Text>
          <View style={styles.wrap}>
            {PAYMENT_METHODS.map((p) => (
              <Chip
                key={p.key}
                label={p.key}
                icon={p.icon}
                selected={paymentMethod === p.key}
                onPress={() => setPaymentMethod(p.key)}
              />
            ))}
          </View>

          {/* Summary */}
          <Card style={styles.summary}>
            <View style={styles.summaryRow}>
              <Text style={styles.muted}>Service</Text>
              <Text style={styles.summaryValue}>{vehicle.key}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.muted}>Pickup & return</Text>
              <Text style={styles.summaryValue} numberOfLines={1}>
                {mode === 'gps' ? CURRENT_LOCATION : placeText.trim() || '—'}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.muted}>Start</Text>
              <Text style={styles.summaryValue}>
                {when === 'now' ? 'As soon as possible' : slot ? formatDateTime(slot) : '—'}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.muted}>Duration</Text>
              <Text style={styles.summaryValue}>
                {duration} hrs{endTime ? ` (until ${formatTime(endTime)})` : ''}
              </Text>
            </View>
            <View style={[styles.summaryRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Estimated fare</Text>
              {estimating ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <Text style={styles.total}>{estimate ? formatCurrency(estimate.fare_amount) : '—'}</Text>
              )}
            </View>
            <Text style={styles.fareNote}>
              {formatCurrency(vehicle.baseFare)} base + {formatCurrency(vehicle.perHour)}/hr · extra time charged at{' '}
              {formatCurrency(vehicle.perHour)}/hr
            </Text>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        <AppButton
          title={estimate ? `Book driver · ${formatCurrency(estimate.fare_amount)}` : 'Book driver'}
          icon="steering"
          onPress={submit}
          loading={submitting}
          disabled={!ready || (when === 'later' && !slot)}
        />
      </View>
    </Screen>
  );
};

export default BookRide;

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 24 },
  cardHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  cardTitle: { fontSize: 13, fontWeight: '700', color: colors.muted, marginLeft: 6, textTransform: 'uppercase', letterSpacing: 0.4 },
  inputRow: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  input: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 8 },
  gpsText: { color: colors.primary, fontWeight: '600' },
  iconBtn: { padding: 6 },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.soft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    marginTop: 6,
  },
  mapBtnText: { color: colors.primary, fontWeight: '700', marginLeft: 6 },
  roundTrip: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  hint: { fontSize: 12, color: colors.muted, marginLeft: 6, flex: 1 },
  label: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 10, marginBottom: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  vehicle: {
    width: 104,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: 'center',
    marginRight: 10,
  },
  vehicleSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  vehicleText: { fontSize: 13, fontWeight: '700', color: colors.text, marginTop: 6 },
  vehicleFare: { fontSize: 11, color: colors.muted, marginTop: 2 },
  muted: { fontSize: 14, color: colors.muted },
  summary: { marginTop: 8 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  summaryValue: { fontSize: 14, fontWeight: '600', color: colors.text, flexShrink: 1, textAlign: 'right', marginLeft: 12 },
  totalRow: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, marginTop: 6, paddingTop: 12 },
  totalLabel: { fontSize: 16, fontWeight: '700', color: colors.text },
  total: { fontSize: 22, fontWeight: '800', color: colors.primary },
  fareNote: { fontSize: 12, color: colors.muted, marginTop: 6 },
  footer: {
    padding: 16,
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
