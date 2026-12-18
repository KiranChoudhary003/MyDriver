import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../../services/api';
import { USE_MOCK_API } from '../../config';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import logo from '../../assets/logo.png';
import { AppButton } from '../common';
import { colors } from '../../theme';
import { isValidEmail } from '../../utils/format';

const Login = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const trimmed = email.trim().toLowerCase();
  const isValid = isValidEmail(trimmed);

  const sendVerification = async () => {
    if (!isValid) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      // The MyDriver backend emails a 6-digit code (in its demo mode no email is sent and any 6 digits work).
      // The same screen signs in existing accounts and registers new ones.
      const sent = USE_MOCK_API ? null : await api.sendOtp(trimmed);
      navigation.navigate('Verification', { email: sent?.email || trimmed, resendAfter: sent?.resend_after, demo: !!sent?.demo });
    } catch (error) {
      Alert.alert('Could not send code', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Image source={logo} style={styles.logo} resizeMode="contain" />
          <Text style={styles.title}>Welcome to MyDriver</Text>
          <Text style={styles.subtitle}>Book a trusted, verified driver in minutes.</Text>

          <Text style={styles.label}>Email address</Text>
          <View style={styles.phoneBox}>
            <Icon name="email-outline" size={22} color={colors.muted} />
            <View style={styles.divider} />
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              maxLength={150}
              style={styles.input}
              returnKeyType="done"
              onSubmitEditing={sendVerification}
            />
            {isValid ? <Icon name="check-circle" size={22} color={colors.success} /> : null}
          </View>

          <AppButton
            title="Continue"
            onPress={sendVerification}
            loading={loading}
            disabled={!isValid}
            style={{ marginTop: 24 }}
          />

          <Text style={styles.terms}>
            We'll email you a 6-digit code. New here? The same code creates your account.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default Login;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  container: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logo: { width: 120, height: 120, alignSelf: 'center', marginBottom: 20 },
  title: { fontSize: 28, fontWeight: '800', color: colors.navy, textAlign: 'center' },
  subtitle: { fontSize: 15, color: colors.muted, textAlign: 'center', marginTop: 8, marginBottom: 36 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 8 },
  phoneBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 56,
    backgroundColor: colors.background,
  },
  prefix: { fontSize: 16, fontWeight: '600', color: colors.text },
  divider: { width: 1, height: 26, backgroundColor: colors.border, marginHorizontal: 12 },
  input: { flex: 1, fontSize: 16, color: colors.text },
  terms: { fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: 18, lineHeight: 18 },
});
