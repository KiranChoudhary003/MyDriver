import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CodeField,
  Cursor,
  useBlurOnFulfill,
  useClearByFocusCell,
} from 'react-native-confirmation-code-field';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppButton } from '../common';
import { colors } from '../../theme';
import { useApp } from '../../context/AppContext';
import { routeAfterAuth } from '../../services/session';
import api from '../../services/api';
import { USE_MOCK_API } from '../../config';

const CELL_COUNT = 6;
const DEFAULT_RESEND_SECONDS = 30; // the backend tells us the real value

const Verification = ({ route, navigation }) => {
  const { email } = route.params;
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const resendSeconds = route.params.resendAfter || DEFAULT_RESEND_SECONDS;
  const [timer, setTimer] = useState(resendSeconds);
  const { setUser } = useApp();

  const ref = useBlurOnFulfill({ value: code, cellCount: CELL_COUNT });
  const [props, getCellOnLayoutHandler] = useClearByFocusCell({ value: code, setValue: setCode });

  useEffect(() => {
    if (timer <= 0) return undefined;
    const t = setTimeout(() => setTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  const confirmCode = async () => {
    if (code.length !== CELL_COUNT) return;
    setLoading(true);
    try {
      if (!USE_MOCK_API) {
        // MyDriver backend login: checks the code that was emailed. New emails get a new account.
        await api.verifyOtp(email, code);
        await routeAfterAuth(navigation, setUser);
      } else {
        navigation.reset({ index: 0, routes: [{ name: 'ProfileSetup', params: { email } }] }); // DEMO: any 6 digits work
      }
    } catch (error) {
      // Wrong, expired or locked code: show what the server says.
      Alert.alert('Could not verify', error.message || 'The code you entered is incorrect. Please try again.');
      setCode('');
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    try {
      const sent = USE_MOCK_API ? null : await api.sendOtp(email);
      setTimer(sent?.resend_after || resendSeconds);
      setCode('');
      Alert.alert('Code sent', `A new code was sent to ${email}.`);
    } catch (error) {
      Alert.alert('Could not resend', error.message);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back} accessibilityLabel="Go back">
        <Icon name="arrow-left" size={24} color={colors.text} />
      </TouchableOpacity>

      <View style={styles.container}>
        <View style={styles.iconWrap}>
          <Icon name="email-check-outline" size={36} color={colors.primary} />
        </View>
        <Text style={styles.title}>Check your email</Text>
        <Text style={styles.subtitle}>
          {route.params.demo ? 'Demo mode — enter any 6 digits for' : 'Enter the 6-digit code sent to'}{'\n'}
          <Text style={{ fontWeight: '700', color: colors.text }}>{email}</Text>
          {route.params.demo ? null : '\nNot there? Check your spam folder.'}
        </Text>

        <CodeField
          ref={ref}
          {...props}
          value={code}
          onChangeText={setCode}
          cellCount={CELL_COUNT}
          rootStyle={styles.codeRoot}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          autoFocus
          renderCell={({ index, symbol, isFocused }) => (
            <View
              key={index}
              style={[styles.cell, isFocused && styles.cellFocused]}
              onLayout={getCellOnLayoutHandler(index)}
            >
              <Text style={styles.cellText}>{symbol || (isFocused ? <Cursor /> : null)}</Text>
            </View>
          )}
        />

        <AppButton
          title="Verify & continue"
          onPress={confirmCode}
          loading={loading}
          disabled={code.length !== CELL_COUNT}
          style={{ marginTop: 32 }}
        />

        <View style={styles.resendRow}>
          {timer > 0 ? (
            <Text style={styles.muted}>Resend code in {timer}s</Text>
          ) : (
            <TouchableOpacity onPress={resend}>
              <Text style={styles.link}>Resend code</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
};

export default Verification;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  back: { padding: 16 },
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 8 },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.soft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: { fontSize: 26, fontWeight: '800', color: colors.navy },
  subtitle: { fontSize: 15, color: colors.muted, marginTop: 8, lineHeight: 22 },
  codeRoot: { marginTop: 32, justifyContent: 'space-between' },
  cell: {
    width: 48,
    height: 56,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cellFocused: { borderColor: colors.primary, backgroundColor: colors.white },
  cellText: { fontSize: 22, fontWeight: '700', color: colors.text, textAlign: 'center' },
  resendRow: { alignItems: 'center', marginTop: 20 },
  muted: { color: colors.muted, fontSize: 14 },
  link: { color: colors.info, fontSize: 15, fontWeight: '700' },
});
