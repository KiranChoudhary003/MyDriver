import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../../theme';
import { ACTIVE_STATUSES } from '../../utils/constants';
import { useApp } from '../../context/AppContext';
import { BookingCard, EmptyState } from '../common';

const FILTERS = [
  { key: 'active', label: 'Active', match: (b) => ACTIVE_STATUSES.includes(b.status) },
  { key: 'completed', label: 'Completed', match: (b) => b.status === 'Completed' },
  { key: 'cancelled', label: 'Cancelled', match: (b) => b.status === 'Cancelled' },
];

const EMPTY = {
  active: { icon: 'calendar-blank-outline', title: 'No active bookings', message: 'Book a driver and you can track the trip here.' },
  completed: { icon: 'check-circle-outline', title: 'No completed trips yet', message: 'Your finished trips will show up here.' },
  cancelled: { icon: 'close-circle-outline', title: 'No cancelled bookings', message: 'Good news — nothing cancelled.' },
};

const Activity = () => {
  const navigation = useNavigation();
  const { bookings, refresh } = useApp();
  const [filter, setFilter] = useState('active');
  const [refreshing, setRefreshing] = useState(false);

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.key, bookings.filter(f.match).length])),
    [bookings]
  );
  const list = useMemo(() => bookings.filter(FILTERS.find((f) => f.key === filter).match), [bookings, filter]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.tabs}>
        {FILTERS.map((f) => {
          const active = f.key === filter;
          return (
            <TouchableOpacity
              key={f.key}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => setFilter(f.key)}
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {f.label}
                {counts[f.key] ? ` (${counts[f.key]})` : ''}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={list}
        keyExtractor={(b) => b.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <BookingCard booking={item} onPress={() => navigation.navigate('BookingDetail', { id: item.id })} />
        )}
        ListEmptyComponent={
          <EmptyState
            {...EMPTY[filter]}
            action={filter === 'active' ? 'Book a driver' : undefined}
            onAction={() => navigation.navigate('BookRide')}
          />
        }
      />
    </View>
  );
};

export default Activity;

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    margin: 16,
    marginBottom: 4,
    backgroundColor: colors.soft,
    borderRadius: 12,
    padding: 4,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  tabActive: { backgroundColor: colors.white },
  tabText: { fontSize: 13, fontWeight: '600', color: colors.muted },
  tabTextActive: { color: colors.primary, fontWeight: '800' },
  list: { padding: 16, paddingBottom: 24, flexGrow: 1 },
});
