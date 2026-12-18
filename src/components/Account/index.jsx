import React from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../theme';
import { formatCurrency, initials } from '../../utils/format';
import { useApp } from '../../context/AppContext';
import api from '../../services/api';
import { Avatar, Card } from '../common';

const SUPPORT_EMAIL = 'support@mydriver.app';
const SUPPORT_PHONE = '+919079609087';

const Row = ({ icon, label, value, onPress, color = colors.text, badge }) => (
  <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
    <View style={styles.rowIcon}>
      <Icon name={icon} size={22} color={color === colors.text ? colors.primary : color} />
    </View>
    <Text style={[styles.rowLabel, { color }]}>{label}</Text>
    {badge ? (
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{badge}</Text>
      </View>
    ) : null}
    {value ? <Text style={styles.rowValue}>{value}</Text> : null}
    <Icon name="chevron-right" size={22} color={colors.muted} />
  </TouchableOpacity>
);

const Account = () => {
  const navigation = useNavigation();
  const { user, setUser, bookings, unreadCount } = useApp();

  const completed = bookings.filter((b) => b.status === 'Completed');
  const spent = completed.filter((b) => b.payment_status === 'Paid').reduce((s, b) => s + Number(b.fare_amount || 0), 0);

  const logout = () => {
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.signOut();
          } catch (e) {
            console.warn(e);
          }
          setUser(null);
          navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        },
      },
    ]);
  };

  const help = () => {
    Alert.alert('Help & support', 'How would you like to reach us?', [
      { text: 'Call', onPress: () => Linking.openURL(`tel:${SUPPORT_PHONE}`) },
      { text: 'Email', onPress: () => Linking.openURL(`mailto:${SUPPORT_EMAIL}`) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Card style={styles.profile}>
        <Avatar label={initials(user?.name)} size={64} />
        <View style={{ flex: 1, marginLeft: 14 }}>
          <Text style={styles.name}>{user?.name || 'Your name'}</Text>
          <Text style={styles.meta}>{user?.phone}</Text>
          {user?.email ? <Text style={styles.meta}>{user.email}</Text> : null}
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate('ProfileSetup', { mode: 'edit' })}
          style={styles.editBtn}
          accessibilityLabel="Edit profile"
        >
          <Icon name="pencil-outline" size={20} color={colors.primary} />
        </TouchableOpacity>
      </Card>

      <View style={styles.stats}>
        <Card style={styles.stat}>
          <Text style={styles.statValue}>{bookings.length}</Text>
          <Text style={styles.statLabel}>Bookings</Text>
        </Card>
        <Card style={styles.stat}>
          <Text style={styles.statValue}>{completed.length}</Text>
          <Text style={styles.statLabel}>Trips done</Text>
        </Card>
        <Card style={styles.stat}>
          <Text style={styles.statValue}>{formatCurrency(spent)}</Text>
          <Text style={styles.statLabel}>Spent</Text>
        </Card>
      </View>

      <Card style={{ paddingVertical: 4 }}>
        <Row icon="history" label="My bookings" onPress={() => navigation.navigate('Layout', { screen: 'Activity' })} />
        <Row icon="wallet-outline" label="Payments" onPress={() => navigation.navigate('Payments')} />
        <Row
          icon="bell-outline"
          label="Notifications"
          badge={unreadCount || null}
          onPress={() => navigation.navigate('Notifications')}
        />
      </Card>

      <Card style={{ paddingVertical: 4 }}>
        <Row icon="lifebuoy" label="Help & support" onPress={help} />
        <Row
          icon="information-outline"
          label="About MyDriver"
          value="v0.0.1"
          onPress={() => Alert.alert('MyDriver', 'Book trusted, verified drivers near you.')}
        />
      </Card>

      <Card style={{ paddingVertical: 4 }}>
        <Row icon="logout" label="Log out" color={colors.danger} onPress={logout} />
      </Card>
    </ScrollView>
  );
};

export default Account;

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 24 },
  profile: { flexDirection: 'row', alignItems: 'center' },
  name: { fontSize: 18, fontWeight: '800', color: colors.text },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  editBtn: { padding: 10, borderRadius: 20, backgroundColor: colors.soft },
  stats: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { flex: 1, alignItems: 'center', marginHorizontal: 4, paddingVertical: 14 },
  statValue: { fontSize: 17, fontWeight: '800', color: colors.primary },
  statLabel: { fontSize: 12, color: colors.muted, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.soft,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: '600' },
  rowValue: { fontSize: 13, color: colors.muted, marginRight: 6 },
  badge: {
    backgroundColor: colors.danger,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  badgeText: { color: colors.white, fontSize: 11, fontWeight: '800' },
});
