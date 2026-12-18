import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppButton } from '../common';
import { colors } from '../../theme';
import api from '../../services/api';
import { pushStatus, requestPushPermission } from '../../web/push';
import { loadSession, saveSession } from '../../web/storage';

// Shown the first time the app is opened: asks the person to allow notifications.
// The browser's own permission pop-up only opens from a tap (required on iPhone and Firefox),
// so this card comes first and "Allow" opens it. "Not now" is remembered; the
// Notifications screen still has a "Turn on notifications" button for later.
const ASKED_KEY = 'mydriver.pushPromptAnswered';
const COPY = {
  title: 'Stay updated on your rides',
  text: 'Get a notification when your driver accepts, arrives, starts or finishes your trip — even when the app is closed.',
};

const PushPrompt = () => {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // A short delay so the start screen shows first.
    const t = setTimeout(() => setVisible(pushStatus() === 'default' && !loadSession(ASKED_KEY)), 1200);
    return () => clearTimeout(t);
  }, []);

  if (!visible) return null;

  const close = (answer) => {
    saveSession(ASKED_KEY, { answer, at: new Date().toISOString() });
    setVisible(false);
  };

  const allow = async () => {
    setBusy(true);
    const result = await requestPushPermission();
    setBusy(false);
    close(result);
    // Already signed in: register this device now (otherwise it happens after login).
    if (result === 'granted') api.enablePush();
  };

  return (
    <View style={styles.backdrop} accessibilityViewIsModal>
      <View style={styles.card} accessibilityRole="alert">
        <View style={styles.iconWrap}>
          <Icon name="bell-ring-outline" size={34} color={colors.primary} />
        </View>
        <Text style={styles.title}>{COPY.title}</Text>
        <Text style={styles.text}>{COPY.text}</Text>
        <AppButton title="Allow notifications" onPress={allow} loading={busy} style={{ marginTop: 20, alignSelf: 'stretch' }} />
        <TouchableOpacity onPress={() => close('later')} style={styles.later} accessibilityRole="button">
          <Text style={styles.laterText}>Not now</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default PushPrompt;

const styles = StyleSheet.create({
  backdrop: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  iconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.soft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 20, fontWeight: '800', color: colors.navy, textAlign: 'center' },
  text: { fontSize: 15, color: colors.muted, textAlign: 'center', marginTop: 8, lineHeight: 22 },
  later: { marginTop: 14, padding: 6 },
  laterText: { fontSize: 15, fontWeight: '600', color: colors.muted },
});
