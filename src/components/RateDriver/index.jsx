import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import api from '../../services/api';
import { useApp } from '../../context/AppContext';
import { colors } from '../../theme';
import { initials } from '../../utils/format';
import { AppButton, Avatar, Chip, Screen, Stars } from '../common';

const LABELS = ['', 'Poor', 'Below average', 'Good', 'Very good', 'Excellent'];
const QUICK = ['On time', 'Safe driving', 'Polite', 'Clean vehicle', 'Knew the route'];

const RateDriver = ({ route, navigation }) => {
  const { id } = route.params;
  const { bookings, refresh } = useApp();
  const booking = bookings.find((b) => b.id === id);
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState([]);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const toggle = (t) => setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));

  const submit = async () => {
    if (!stars) {
      Alert.alert('Choose a rating', 'Tap the stars to rate your driver.');
      return;
    }
    setSaving(true);
    try {
      const text = [tags.join(', '), comment.trim()].filter(Boolean).join('. ');
      await api.rateBooking(id, { stars, comment: text });
      await refresh();
      navigation.goBack();
    } catch (e) {
      Alert.alert('Could not submit', e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen title="Rate your driver">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.center}>
            <Avatar label={initials(booking?.driver?.name)} size={80} />
            <Text style={styles.name}>{booking?.driver?.name || 'Your driver'}</Text>
            <Text style={styles.meta}>How was your trip?</Text>
            <View style={{ marginTop: 16 }}>
              <Stars value={stars} size={40} onChange={setStars} />
            </View>
            <Text style={styles.label}>{LABELS[stars]}</Text>
          </View>

          <Text style={styles.section}>What went well?</Text>
          <View style={styles.wrap}>
            {QUICK.map((t) => (
              <Chip key={t} label={t} selected={tags.includes(t)} onPress={() => toggle(t)} />
            ))}
          </View>

          <Text style={styles.section}>Comments (optional)</Text>
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Tell us more about your trip"
            placeholderTextColor={colors.muted}
            multiline
            maxLength={300}
            style={styles.input}
          />

          <AppButton title="Submit rating" onPress={submit} loading={saving} disabled={!stars} style={{ marginTop: 24 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
};

export default RateDriver;

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 32 },
  center: { alignItems: 'center', marginVertical: 12 },
  name: { fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 12 },
  meta: { fontSize: 14, color: colors.muted, marginTop: 4 },
  label: { fontSize: 15, fontWeight: '700', color: colors.star, marginTop: 8, minHeight: 20 },
  section: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 20, marginBottom: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  input: {
    minHeight: 100,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.white,
    textAlignVertical: 'top',
  },
});
