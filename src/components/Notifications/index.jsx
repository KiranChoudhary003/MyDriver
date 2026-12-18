import React, { useState } from 'react';
import { pushStatus } from '../../web/push';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import api from '../../services/api';
import { useApp } from '../../context/AppContext';
import { colors } from '../../theme';
import { timeAgo } from '../../utils/format';
import { EmptyState, Screen } from '../common';

// Types match the admin panel's Notifications screen.
const TYPE_STYLE = {
  Info: { icon: 'information-outline', color: colors.info },
  Alert: { icon: 'alert-circle-outline', color: colors.danger },
  Reminder: { icon: 'clock-outline', color: colors.warning },
};

const Notifications = () => {
  const { notifications, unreadCount, refresh } = useApp();
  const [refreshing, setRefreshing] = useState(false);

  const markRead = async (id) => {
    await api.markNotificationRead(id);
    await refresh();
  };

  // Push permission not asked yet (or iPhone, where it must come from a tap): offer a button.
  const [push, setPush] = useState(pushStatus());
  const turnOnPush = async () => {
    await api.enablePush(true);
    setPush(pushStatus());
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  return (
    <Screen
      title="Notifications"
      right={
        unreadCount > 0 ? (
          <TouchableOpacity onPress={() => markRead(null)}>
            <Text style={styles.markAll}>Mark all read</Text>
          </TouchableOpacity>
        ) : null
      }
    >
      {push === 'default' ? (
        <TouchableOpacity style={styles.pushBanner} onPress={turnOnPush} accessibilityRole="button">
          <Icon name="bell-ring-outline" size={22} color={colors.white} />
          <Text style={styles.pushText}>Turn on notifications to get updates even when the app is closed</Text>
        </TouchableOpacity>
      ) : null}
      <FlatList
        data={notifications}
        keyExtractor={(n) => String(n.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => {
          const t = TYPE_STYLE[item.type] || TYPE_STYLE.Info;
          return (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => !item.is_read && markRead(item.id)}
              style={[styles.item, !item.is_read && styles.unread]}
            >
              <View style={[styles.icon, { backgroundColor: `${t.color}1f` }]}>
                <Icon name={t.icon} size={22} color={t.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.message, !item.is_read && { fontWeight: '700' }]}>{item.message}</Text>
                <Text style={styles.time}>
                  {item.type} · {timeAgo(item.created_at)}
                </Text>
              </View>
              {!item.is_read && <View style={styles.dot} />}
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <EmptyState icon="bell-sleep-outline" title="No notifications" message="Updates about your bookings will appear here." />
        }
      />
    </Screen>
  );
};

export default Notifications;

const styles = StyleSheet.create({
  pushBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    margin: 16,
    marginBottom: 0,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  pushText: { flex: 1, color: colors.white, fontSize: 14, fontWeight: '600' },
  list: { padding: 16, flexGrow: 1 },
  markAll: { color: colors.info, fontWeight: '700', fontSize: 13 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  unread: { backgroundColor: colors.soft },
  icon: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  message: { fontSize: 14, color: colors.text, lineHeight: 20 },
  time: { fontSize: 12, color: colors.muted, marginTop: 4 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.info, marginLeft: 8 },
});
