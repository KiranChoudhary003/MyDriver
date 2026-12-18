import React, { useCallback, useContext, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { LocationContext } from '../LocationContext/LocationContext';
import { useApp } from '../../context/AppContext';
import api from '../../services/api';
import { colors, shadow, statusColors } from '../../theme';
import { VEHICLE_TYPES } from '../../utils/constants';
import { initials } from '../../utils/format';
import { Avatar, Card, EmptyState, SectionTitle, Stars } from '../common';

const STATUS_TEXT = {
  Pending: 'Finding you a driver…',
  Accepted: 'Driver assigned',
  Ongoing: 'Ride in progress',
};

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

const Home = () => {
  const navigation = useNavigation();
  const { location } = useContext(LocationContext);
  const { user, activeBooking, refresh } = useApp();
  const [drivers, setDrivers] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadDrivers = useCallback(async () => {
    try {
      const list = await api.getNearbyDrivers({
        latitude: location?.latitude,
        longitude: location?.longitude,
      });
      setDrivers(list || []);
    } catch (e) {
      console.warn('Could not load drivers:', e.message);
    }
  }, [location?.latitude, location?.longitude]);

  useFocusEffect(
    useCallback(() => {
      loadDrivers();
    }, [loadDrivers])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadDrivers(), refresh()]);
    setRefreshing(false);
  };

  const book = (vehicleType) => navigation.navigate('BookRide', vehicleType ? { vehicleType } : undefined);
  const hasLocation = location?.latitude != null;

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={styles.hello}>
        {greeting()}, {user?.name?.split(' ')[0] || 'there'} 👋
      </Text>
      <Text style={styles.sub}>Where do you need a driver today?</Text>

      {/* Search-style entry to the booking flow */}
      <TouchableOpacity style={styles.searchCard} activeOpacity={0.85} onPress={() => book()}>
        <View style={styles.searchRow}>
          <Icon name="crosshairs-gps" size={20} color={colors.success} />
          <Text style={styles.searchPickup} numberOfLines={1}>
            {hasLocation
              ? `Current location (${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)})`
              : 'Location unavailable — enter pickup manually'}
          </Text>
        </View>
        <View style={styles.searchDivider} />
        <View style={styles.searchRow}>
          <Icon name="steering" size={20} color={colors.primary} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={[styles.searchWhere, { marginLeft: 0 }]}>Book a driver</Text>
            <Text style={styles.searchHint}>Round trip — picks you up & drops you back</Text>
          </View>
          <View style={styles.goBtn}>
            <Icon name="arrow-right" size={20} color={colors.white} />
          </View>
        </View>
      </TouchableOpacity>

      {activeBooking && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('BookingDetail', { id: activeBooking.id })}
          style={[styles.activeCard, { borderLeftColor: statusColors[activeBooking.status] }]}
        >
          <Icon name="steering" size={26} color={statusColors[activeBooking.status]} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.activeTitle}>{STATUS_TEXT[activeBooking.status]}</Text>
            <Text style={styles.activeSub} numberOfLines={1}>
              {activeBooking.driver ? `${activeBooking.driver.name} · ` : ''}
              {activeBooking.duration_hours ? `${activeBooking.duration_hours} hrs · ` : ''}
              {activeBooking.pickup_address}
            </Text>
          </View>
          <Icon name="chevron-right" size={24} color={colors.muted} />
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.permCard}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('PermanentDrivers')}
      >
        <View style={styles.permIcon}>
          <Icon name="account-tie" size={26} color={colors.primary} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.activeTitle}>Hire a permanent driver</Text>
          <Text style={styles.activeSub}>Full-time drivers looking for a monthly job</Text>
        </View>
        <Icon name="chevron-right" size={24} color={colors.muted} />
      </TouchableOpacity>

      <SectionTitle action="See all" onAction={() => navigation.navigate('Layout', { screen: 'Services' })}>
        Choose a service
      </SectionTitle>
      <View style={styles.grid}>
        {VEHICLE_TYPES.map((v) => (
          <TouchableOpacity key={v.key} style={styles.tile} activeOpacity={0.85} onPress={() => book(v.key)}>
            <View style={styles.tileIcon}>
              <Icon name={v.icon} size={30} color={colors.primary} />
            </View>
            <Text style={styles.tileText}>{v.key}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <SectionTitle>Drivers near you</SectionTitle>
      {drivers.length === 0 ? (
        <Card>
          <EmptyState icon="account-search-outline" title="No drivers online nearby" message="Pull down to refresh, or book and we'll find one for you." />
        </Card>
      ) : (
        drivers.slice(0, 5).map((d) => (
          <Card key={d.id} style={styles.driverRow}>
            <Avatar label={initials(d.name)} size={44} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.driverName}>{d.name}</Text>
              <View style={[styles.inline, { marginTop: 3 }]}>
                <Stars value={d.rating} size={13} />
                <Text style={styles.driverMeta}> {Number(d.rating).toFixed(1)} · {d.experience_years} yrs</Text>
              </View>
              <Text style={styles.driverMeta}>{d.vehicle_type}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.distance}>{d.distance_km != null ? `${d.distance_km.toFixed(1)} km` : ''}</Text>
              <TouchableOpacity onPress={() => book(d.vehicle_type)} style={styles.smallBtn}>
                <Text style={styles.smallBtnText}>Book</Text>
              </TouchableOpacity>
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
};

export default Home;

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 24 },
  hello: { fontSize: 24, fontWeight: '800', color: colors.navy },
  sub: { fontSize: 15, color: colors.muted, marginTop: 4, marginBottom: 16 },
  searchCard: { backgroundColor: colors.white, borderRadius: 16, padding: 16, marginBottom: 16, ...shadow },
  searchRow: { flexDirection: 'row', alignItems: 'center' },
  searchPickup: { flex: 1, marginLeft: 12, fontSize: 14, color: colors.muted },
  searchDivider: { height: 1, backgroundColor: colors.border, marginVertical: 12, marginLeft: 32 },
  searchWhere: { flex: 1, marginLeft: 12, fontSize: 18, fontWeight: '700', color: colors.text },
  searchHint: { fontSize: 12, color: colors.muted, marginTop: 2 },
  goBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderLeftWidth: 5,
    ...shadow,
  },
  activeTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  activeSub: { fontSize: 13, color: colors.muted, marginTop: 2 },
  permCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    ...shadow,
  },
  permIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.soft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 8 },
  tile: {
    width: '23.5%',
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
    ...shadow,
  },
  tileIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.soft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  tileText: { fontSize: 12, fontWeight: '600', color: colors.text, textAlign: 'center' },
  driverRow: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  inline: { flexDirection: 'row', alignItems: 'center' },
  driverName: { fontSize: 15, fontWeight: '700', color: colors.text },
  driverMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  distance: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  smallBtn: { backgroundColor: colors.soft, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 14 },
  smallBtnText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
});
