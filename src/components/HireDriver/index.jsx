import React, { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import api from '../../services/api';
import { colors } from '../../theme';
import { MIN_SALARY, SALARY_STEP, SHIFTS, START_OPTIONS } from '../../utils/constants';
import { formatCurrency, formatDate, initials } from '../../utils/format';
import { AppButton, Avatar, Card, Chip, Screen, Stars } from '../common';

const HireDriver = ({ navigation, route }) => {
  const { driver } = route.params;
  const [salary, setSalary] = useState(driver.expected_salary);
  const [shift, setShift] = useState(driver.preferred_shift || 'Day');
  const [startDays, setStartDays] = useState(START_OPTIONS[1].days);
  const [workLocation, setWorkLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const startDate = useMemo(() => {
    const d = new Date();
    d.setHours(9, 0, 0, 0);
    d.setDate(d.getDate() + startDays);
    return d;
  }, [startDays]);

  const belowExpected = salary < driver.expected_salary;
  const ready = workLocation.trim().length >= 3;

  const submit = async () => {
    setSubmitting(true);
    try {
      await api.createHireRequest({
        driver_id: driver.id,
        monthly_salary: salary,
        shift,
        start_date: startDate.toISOString(),
        work_location: workLocation.trim(),
        notes: notes.trim(),
      });
      navigation.replace('MyHires', { justSent: true });
    } catch (e) {
      Alert.alert('Could not send request', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen title="Hire permanently">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Card style={styles.row}>
            <Avatar label={initials(driver.name)} size={52} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.name}>{driver.name}</Text>
              <View style={[styles.row, { marginTop: 2 }]}>
                <Stars value={driver.rating} size={13} />
                <Text style={styles.meta}> {Number(driver.rating).toFixed(1)}</Text>
              </View>
              <Text style={styles.meta}>
                {driver.vehicle_type} · {driver.experience_years} yrs experience
              </Text>
            </View>
          </Card>

          {/* Monthly offer */}
          <Text style={styles.label}>Your monthly offer</Text>
          <Card>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => setSalary((s) => Math.max(MIN_SALARY, s - SALARY_STEP))}
                accessibilityLabel="Decrease offer"
              >
                <Icon name="minus" size={22} color={colors.primary} />
              </TouchableOpacity>
              <View style={{ alignItems: 'center' }}>
                <Text style={styles.salary}>{formatCurrency(salary)}</Text>
                <Text style={styles.meta}>per month</Text>
              </View>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => setSalary((s) => s + SALARY_STEP)}
                accessibilityLabel="Increase offer"
              >
                <Icon name="plus" size={22} color={colors.primary} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.note, belowExpected && { color: colors.warning }]}>
              {belowExpected
                ? `Below the driver's expected ${formatCurrency(driver.expected_salary)} — they may decline.`
                : `Driver expects ${formatCurrency(driver.expected_salary)}/month.`}
            </Text>
          </Card>

          {/* Shift */}
          <Text style={styles.label}>Shift</Text>
          <View style={styles.wrap}>
            {SHIFTS.map((s) => (
              <Chip key={s.key} label={`${s.label} · ${s.hint}`} selected={shift === s.key} onPress={() => setShift(s.key)} />
            ))}
          </View>

          {/* Start date */}
          <Text style={styles.label}>Joining date</Text>
          <View style={styles.wrap}>
            {START_OPTIONS.map((o) => (
              <Chip key={o.days} label={o.label} selected={startDays === o.days} onPress={() => setStartDays(o.days)} />
            ))}
          </View>
          <Text style={styles.note}>Starts {formatDate(startDate)}</Text>

          {/* Work location */}
          <Text style={styles.label}>Work location</Text>
          <Card style={{ paddingVertical: 4 }}>
            <TextInput
              value={workLocation}
              onChangeText={setWorkLocation}
              placeholder="Area / address where the driver reports"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
          </Card>

          <Text style={styles.label}>Notes (optional)</Text>
          <Card style={{ paddingVertical: 4 }}>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Weekly off, duties, vehicle details…"
              placeholderTextColor={colors.muted}
              multiline
              style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        <AppButton
          title={`Send offer · ${formatCurrency(salary)}/month`}
          icon="send"
          onPress={submit}
          loading={submitting}
          disabled={!ready}
        />
      </View>
    </Screen>
  );
};

export default HireDriver;

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 24 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  name: { fontSize: 17, fontWeight: '700', color: colors.text },
  meta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  label: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 10, marginBottom: 10 },
  salary: { fontSize: 26, fontWeight: '800', color: colors.primary },
  stepBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.soft, justifyContent: 'center', alignItems: 'center' },
  note: { fontSize: 12, color: colors.muted, marginTop: 8 },
  input: { fontSize: 15, color: colors.text, paddingVertical: 10 },
  footer: {
    padding: 16,
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
