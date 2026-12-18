import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import api from '../../services/api';
import { colors } from '../../theme';
import { formatCurrency, formatDate, initials } from '../../utils/format';
import { Avatar, Card, EmptyState, Screen, StatusBadge } from '../common';

// The user's permanent-hire requests and their answers from drivers.
const MyHires = ({ navigation, route }) => {
  const [hires, setHires] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(() => api.getHireRequests().then((l) => setHires(l || [])).catch(() => setHires([])), []);

  useEffect(() => {
    load();
    return api.subscribe(load); // driver answers arrive live
  }, [load]);

  const cancel = (h) =>
    Alert.alert('Cancel request?', `Withdraw your offer to ${h.driver?.name}?`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel request',
        style: 'destructive',
        onPress: async () => {
          setBusyId(h.id);
          try {
            await api.cancelHireRequest(h.id);
            await load();
          } catch (e) {
            Alert.alert('Could not cancel', e.message);
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);

  const renderHire = ({ item: h }) => (
    <Card>
      <View style={styles.row}>
        <Avatar label={initials(h.driver?.name)} size={46} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.name}>{h.driver?.name || 'Driver'}</Text>
          <Text style={styles.meta}>
            {h.id} · {h.vehicle_type}
          </Text>
        </View>
        <StatusBadge status={h.status} />
      </View>
      <View style={styles.details}>
        <Text style={styles.line}>
          <Text style={styles.strong}>{formatCurrency(h.monthly_salary)}</Text>/month · {h.shift} shift
        </Text>
        <Text style={styles.line}>Joining {formatDate(h.start_date)}</Text>
        <Text style={styles.line} numberOfLines={2}>
          {h.work_location}
        </Text>
      </View>
      {h.status === 'Requested' && (
        <Text style={styles.waiting}>Waiting for the driver to respond…</Text>
      )}
      {h.status === 'Accepted' && h.driver && (
        <TouchableOpacity style={styles.callBtn} onPress={() => Linking.openURL(`tel:${h.driver.phone}`)}>
          <Icon name="phone" size={18} color={colors.white} />
          <Text style={styles.callText}>Call {h.driver.name.split(' ')[0]}</Text>
        </TouchableOpacity>
      )}
      {h.status === 'Requested' && (
        <TouchableOpacity onPress={() => cancel(h)} disabled={busyId === h.id} style={styles.cancel}>
          <Text style={styles.cancelText}>Cancel request</Text>
        </TouchableOpacity>
      )}
    </Card>
  );

  return (
    <Screen title="My hire requests">
      {hires === null ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={hires}
          keyExtractor={(h) => h.id}
          renderItem={renderHire}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            route?.params?.justSent ? (
              <Card style={styles.sent}>
                <Icon name="check-circle" size={20} color={colors.success} />
                <Text style={styles.sentText}>Offer sent! You will be notified when the driver responds.</Text>
              </Card>
            ) : null
          }
          ListEmptyComponent={
            <Card>
              <EmptyState
                icon="account-tie-outline"
                title="No hire requests yet"
                message="Find a driver who wants a permanent job and send an offer."
                action="Browse permanent drivers"
                onAction={() => navigation.replace('PermanentDrivers')}
              />
            </Card>
          }
        />
      )}
    </Screen>
  );
};

export default MyHires;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16, paddingBottom: 24 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  details: { marginTop: 12 },
  line: { fontSize: 14, color: colors.text, marginVertical: 2 },
  strong: { fontWeight: '800' },
  waiting: { fontSize: 12, color: colors.muted, marginTop: 8 },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.success,
    borderRadius: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  callText: { color: colors.white, fontWeight: '700', marginLeft: 8 },
  cancel: { alignSelf: 'flex-start', marginTop: 10 },
  cancelText: { color: colors.danger, fontWeight: '700', fontSize: 14 },
  sent: { flexDirection: 'row', alignItems: 'center' },
  sentText: { flex: 1, marginLeft: 10, fontSize: 14, color: colors.text },
});
