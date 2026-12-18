import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import api from '../../services/api';
import { useApp } from '../../context/AppContext';
import { colors } from '../../theme';
import { PAYMENT_METHODS } from '../../utils/constants';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { Card, EmptyState, Screen, StatusBadge } from '../common';

const Payments = () => {
  const { bookings } = useApp();
  const [payments, setPayments] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setPayments((await api.getPayments()) || []);
    } catch (e) {
      console.warn('Could not load payments:', e.message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const total = payments.filter((p) => p.status === 'Paid').reduce((s, p) => s + Number(p.amount || 0), 0);
  const due = bookings
    .filter((b) => b.status === 'Completed' && b.payment_status !== 'Paid')
    .reduce((s, b) => s + Number(b.fare_amount || 0), 0);

  return (
    <Screen title="Payments">
      <FlatList
        data={payments}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <View style={styles.summary}>
            <Card style={[styles.box, { backgroundColor: colors.primary }]}>
              <Text style={[styles.boxLabel, { color: colors.soft }]}>Total paid</Text>
              <Text style={[styles.boxValue, { color: colors.white }]}>{formatCurrency(total)}</Text>
            </Card>
            <Card style={styles.box}>
              <Text style={styles.boxLabel}>Amount due</Text>
              <Text style={[styles.boxValue, { color: due ? colors.danger : colors.text }]}>{formatCurrency(due)}</Text>
            </Card>
          </View>
        }
        renderItem={({ item }) => {
          const method = PAYMENT_METHODS.find((m) => m.key === item.payment_method);
          return (
            <Card style={styles.row}>
              <View style={styles.icon}>
                <Icon name={method?.icon || 'cash'} size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>Booking {item.booking_id}</Text>
                <Text style={styles.meta}>
                  {item.payment_method} · {formatDateTime(item.payment_date)}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.amount}>{formatCurrency(item.amount)}</Text>
                <View style={{ marginTop: 4 }}>
                  <StatusBadge status={item.status} type="payment" />
                </View>
              </View>
            </Card>
          );
        }}
        ListEmptyComponent={
          <EmptyState icon="wallet-outline" title="No payments yet" message="Payments for your completed trips will show up here." />
        }
      />
    </Screen>
  );
};

export default Payments;

const styles = StyleSheet.create({
  list: { padding: 16, flexGrow: 1 },
  summary: { flexDirection: 'row', gap: 10, marginBottom: 6 },
  box: { flex: 1 },
  boxLabel: { fontSize: 13, color: colors.muted },
  boxValue: { fontSize: 22, fontWeight: '800', marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.soft,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  meta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  amount: { fontSize: 16, fontWeight: '800', color: colors.text },
});
