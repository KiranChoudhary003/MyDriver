import React, { useCallback, useContext, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { LocationContext } from '../LocationContext/LocationContext';
import api from '../../services/api';
import { colors } from '../../theme';
import { VEHICLE_TYPES } from '../../utils/constants';
import { formatCurrency, initials } from '../../utils/format';
import { Avatar, Card, Chip, EmptyState, Screen, Stars } from '../common';

// Drivers who want a full-time job. The user picks one and sends a monthly offer.
const PermanentDrivers = ({ navigation }) => {
  const { location } = useContext(LocationContext);
  const [vehicle, setVehicle] = useState(null); // null = all
  const [drivers, setDrivers] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const list = await api.getPermanentDrivers({
        latitude: location?.latitude,
        longitude: location?.longitude,
        vehicle_type: vehicle || undefined,
      });
      setDrivers(list || []);
    } catch (e) {
      setError(e.message);
      setDrivers([]);
    }
  }, [location?.latitude, location?.longitude, vehicle]);

  // Reload on focus so a driver who just accepted another offer disappears.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const renderDriver = ({ item: d }) => (
    <Card>
      <View style={styles.row}>
        <Avatar label={initials(d.name)} size={52} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <View style={styles.row}>
            <Text style={styles.name}>{d.name}</Text>
            <Icon name="check-decagram" size={16} color={colors.info} style={{ marginLeft: 4 }} />
          </View>
          <View style={[styles.row, { marginTop: 2 }]}>
            <Stars value={d.rating} size={13} />
            <Text style={styles.meta}> {Number(d.rating).toFixed(1)}</Text>
          </View>
          <Text style={styles.meta}>
            {d.vehicle_type} · {d.experience_years} yrs experience
          </Text>
        </View>
      </View>
      <View style={styles.footer}>
        <View>
          <Text style={styles.salary}>{formatCurrency(d.expected_salary)}/month</Text>
          <Text style={styles.meta}>
            Expected · {d.preferred_shift} shift{d.distance_km != null ? ` · ${d.distance_km.toFixed(1)} km away` : ''}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.hireBtn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('HireDriver', { driver: d })}
        >
          <Text style={styles.hireText}>Hire</Text>
        </TouchableOpacity>
      </View>
    </Card>
  );

  return (
    <Screen
      title="Permanent drivers"
      right={
        <TouchableOpacity onPress={() => navigation.navigate('MyHires')} accessibilityLabel="My hire requests">
          <Icon name="clipboard-text-clock-outline" size={24} color={colors.text} />
        </TouchableOpacity>
      }
    >
      <View style={styles.filters}>
        <Chip label="All" selected={vehicle === null} onPress={() => setVehicle(null)} />
        {VEHICLE_TYPES.map((v) => (
          <Chip key={v.key} label={v.key} icon={v.icon} selected={vehicle === v.key} onPress={() => setVehicle(v.key)} />
        ))}
      </View>

      {drivers === null ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={drivers}
          keyExtractor={(d) => String(d.id)}
          renderItem={renderDriver}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={styles.intro}>
              These verified drivers are looking for a full-time job. Send an offer and they will accept or decline.
            </Text>
          }
          ListEmptyComponent={
            <Card>
              <EmptyState
                icon="account-search-outline"
                title={error ? 'Could not load drivers' : 'No permanent drivers available'}
                message={error || 'Try another vehicle type, or check back later.'}
                action={error ? 'Try again' : undefined}
                onAction={load}
              />
            </Card>
          }
        />
      )}
    </Screen>
  );
};

export default PermanentDrivers;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, paddingTop: 12 },
  list: { padding: 16, paddingTop: 4, paddingBottom: 24 },
  intro: { fontSize: 13, color: colors.muted, marginBottom: 12, lineHeight: 18 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  salary: { fontSize: 16, fontWeight: '800', color: colors.primary },
  hireBtn: { backgroundColor: colors.primary, paddingHorizontal: 22, paddingVertical: 9, borderRadius: 18 },
  hireText: { color: colors.white, fontWeight: '700', fontSize: 14 },
});
