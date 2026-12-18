import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../theme';
import { DURATIONS, LOWEST_FARE, VEHICLE_TYPES } from '../../utils/constants';
import { formatCurrency } from '../../utils/format';
import { Card, SectionTitle } from '../common';

const STEPS = [
  { icon: 'map-marker-radius', title: 'Set your pickup point', text: 'Pick it on the map — the driver brings you back here.' },
  { icon: 'account-check-outline', title: 'Get a verified driver', text: 'Every driver is document-checked by our team.' },
  { icon: 'cash-check', title: 'Ride, pay & rate', text: 'Pay by cash, UPI or card, then rate your driver.' },
];

const Services = () => {
  const navigation = useNavigation();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Our services</Text>
      <Text style={styles.sub}>
        Hire a driver by the hour for a round trip. Fares start at {formatCurrency(LOWEST_FARE)} for {DURATIONS[0]} hrs.
      </Text>

      {VEHICLE_TYPES.map((v) => (
        <TouchableOpacity
          key={v.key}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('BookRide', { vehicleType: v.key })}
        >
          <Card style={styles.row}>
            <View style={styles.icon}>
              <Icon name={v.icon} size={32} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{v.key}</Text>
              <Text style={styles.desc}>{v.description}</Text>
              <Text style={styles.price}>
                {formatCurrency(v.baseFare)} base + {formatCurrency(v.perHour)}/hr
              </Text>
            </View>
            <Icon name="chevron-right" size={26} color={colors.muted} />
          </Card>
        </TouchableOpacity>
      ))}

      <SectionTitle>Need a driver full-time?</SectionTitle>
      <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.navigate('PermanentDrivers')}>
        <Card style={styles.row}>
          <View style={styles.icon}>
            <Icon name="account-tie" size={32} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>Permanent driver</Text>
            <Text style={styles.desc}>Hire a verified driver on a monthly salary</Text>
          </View>
          <Icon name="chevron-right" size={26} color={colors.muted} />
        </Card>
      </TouchableOpacity>

      <SectionTitle>How it works</SectionTitle>
      <Card>
        {STEPS.map((s, i) => (
          <View key={s.title} style={[styles.step, i < STEPS.length - 1 && styles.stepBorder]}>
            <View style={styles.stepNum}>
              <Icon name={s.icon} size={20} color={colors.white} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.stepTitle}>{s.title}</Text>
              <Text style={styles.desc}>{s.text}</Text>
            </View>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
};

export default Services;

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 24 },
  title: { fontSize: 24, fontWeight: '800', color: colors.navy },
  sub: { fontSize: 14, color: colors.muted, marginTop: 4, marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: colors.soft,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  desc: { fontSize: 13, color: colors.muted, marginTop: 2 },
  price: { fontSize: 13, fontWeight: '700', color: colors.primary, marginTop: 6 },
  step: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  stepBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  stepNum: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  stepTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
});
