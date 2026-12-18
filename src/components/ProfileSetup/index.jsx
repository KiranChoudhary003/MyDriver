import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppButton, Avatar, Screen } from '../common';
import { colors } from '../../theme';
import { initials } from '../../utils/format';
import { useApp } from '../../context/AppContext';
import api from '../../services/api';

// Registration after the first sign-in (name & mobile number) and Account → Edit profile.
// The email is the login, so it is shown but can't be changed here.
const ProfileSetup = ({ navigation, route }) => {
  const isEdit = route?.params?.mode === 'edit';
  const { user, setUser } = useApp();
  const [name, setName] = useState(user?.name || '');
  const [digits, setDigits] = useState(String(user?.phone || '').replace(/^\+91/, '').replace(/\D/g, ''));
  const [email, setEmail] = useState(user?.email || route?.params?.email || '');
  const [saving, setSaving] = useState(false);

  // Fresh sign-up: the app has no profile yet, so read the email from the server.
  useEffect(() => {
    if (email) return;
    api.getProfile().then((p) => {
      if (p?.email) setEmail(p.email);
      if (p?.name) setName((n) => n || p.name);
      if (p?.phone) setDigits((d) => d || String(p.phone).replace(/^\+91/, ''));
    }).catch(() => {});
  }, []);

  const save = async () => {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      Alert.alert('Name required', 'Please enter your full name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      Alert.alert('Mobile number required', 'Please enter a valid 10-digit mobile number. Your driver uses it to call you.');
      return;
    }
    setSaving(true);
    try {
      const profile = await api.saveProfile({ name: trimmedName, phone: `+91${digits}`, email });
      setUser(profile);
      if (isEdit) navigation.goBack();
      else navigation.reset({ index: 0, routes: [{ name: 'Layout' }] });
    } catch (e) {
      Alert.alert('Could not save', e.message);
    } finally {
      setSaving(false);
    }
  };

  const form = (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {!isEdit && (
          <>
            <Text style={styles.title}>Tell us about you</Text>
            <Text style={styles.subtitle}>Your driver will see your name when you book.</Text>
          </>
        )}

        <View style={styles.avatarWrap}>
          <Avatar label={initials(name)} size={84} />
        </View>

        <Text style={styles.label}>Full name *</Text>
        <View style={styles.inputBox}>
          <Icon name="account-outline" size={20} color={colors.muted} />
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Ritika Sharma"
            placeholderTextColor={colors.muted}
            style={styles.input}
            autoCapitalize="words"
          />
        </View>

        <Text style={styles.label}>Mobile number *</Text>
        <View style={styles.inputBox}>
          <Text style={styles.prefix}>+91</Text>
          <TextInput
            value={digits}
            onChangeText={(t) => setDigits(t.replace(/\D/g, '').slice(0, 10))}
            placeholder="98765 43210"
            placeholderTextColor={colors.muted}
            style={styles.input}
            keyboardType="phone-pad"
            maxLength={10}
          />
        </View>

        <Text style={styles.label}>Email (used to sign in)</Text>
        <View style={[styles.inputBox, { backgroundColor: colors.soft }]}>
          <Icon name="email-outline" size={20} color={colors.muted} />
          <Text style={[styles.input, { color: colors.muted }]} numberOfLines={1}>{email || '—'}</Text>
          <Icon name="lock-outline" size={18} color={colors.muted} />
        </View>

        <AppButton
          title={isEdit ? 'Save changes' : 'Continue'}
          onPress={save}
          loading={saving}
          style={{ marginTop: 28 }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );

  if (isEdit) return <Screen title="Edit profile">{form}</Screen>;
  return <SafeAreaView style={styles.safe}>{form}</SafeAreaView>;
};

export default ProfileSetup;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  container: { padding: 24, flexGrow: 1 },
  title: { fontSize: 26, fontWeight: '800', color: colors.navy, marginTop: 16 },
  subtitle: { fontSize: 15, color: colors.muted, marginTop: 6 },
  avatarWrap: { alignItems: 'center', marginVertical: 24 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 8, marginTop: 14 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 54,
    backgroundColor: colors.white,
  },
  input: { flex: 1, fontSize: 16, color: colors.text, marginLeft: 10 },
  prefix: { fontSize: 16, fontWeight: '600', color: colors.text },
});
