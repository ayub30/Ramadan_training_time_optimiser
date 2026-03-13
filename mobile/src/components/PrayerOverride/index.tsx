/**
 * PrayerOverride — bottom sheet for manual prayer time editing.
 * Stores validated overrides in MMKV under prayer-override-{YYYY-MM-DD}.
 * Matches the OnboardingSheet dark Ramadan aesthetic.
 * Immutable: builds new override object from state, never mutates props.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { createMMKV } from 'react-native-mmkv';

const storage = createMMKV({ id: 'prayer-override-cache' });

const PRAYER_NAMES = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const;
type PrayerName = (typeof PRAYER_NAMES)[number];

const HH_MM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface PrayerTimes {
  Fajr: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

export interface PrayerOverrideProps {
  prayerTimes: PrayerTimes;
  onSave: (overrides: Partial<PrayerTimes>) => void;
  onDismiss: () => void;
}

function todayDateString(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getOverrideKey(date: string): string {
  return `prayer-override-${date}`;
}

export function loadOverrides(date: string): Partial<PrayerTimes> {
  const raw = storage.getString(getOverrideKey(date));
  if (!raw) return {};
  return JSON.parse(raw) as Partial<PrayerTimes>;
}

export function saveOverrides(
  date: string,
  overrides: Partial<PrayerTimes>,
): void {
  storage.set(getOverrideKey(date), JSON.stringify(overrides));
}

export default function PrayerOverride({
  prayerTimes,
  onSave,
  onDismiss,
}: PrayerOverrideProps): React.ReactElement {
  const [values, setValues] = useState<Record<PrayerName, string>>({
    Fajr: prayerTimes.Fajr,
    Dhuhr: prayerTimes.Dhuhr,
    Asr: prayerTimes.Asr,
    Maghrib: prayerTimes.Maghrib,
    Isha: prayerTimes.Isha,
  });
  const [errors, setErrors] = useState<Partial<Record<PrayerName, string>>>({});

  function handleChange(prayer: PrayerName, text: string): void {
    setValues((prev) => ({ ...prev, [prayer]: text }));
    setErrors((prev) => {
      const { [prayer]: _, ...rest } = prev;
      return rest;
    });
  }

  function handleSave(): void {
    const newErrors: Partial<Record<PrayerName, string>> = {};

    for (const name of PRAYER_NAMES) {
      const val = values[name].trim();
      if (val !== '' && !HH_MM_REGEX.test(val)) {
        newErrors[name] = 'Enter time as HH:MM (e.g. 18:45)';
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Build immutable overrides object — only include non-empty fields
    const overrides: Partial<PrayerTimes> = {};
    for (const name of PRAYER_NAMES) {
      const val = values[name].trim();
      if (val !== '') {
        overrides[name] = val;
      }
    }

    const today = todayDateString();
    saveOverrides(today, overrides);
    onSave(overrides);
    onDismiss();
  }

  return (
    <View testID="prayer-override-sheet" style={styles.container}>
      <Text style={styles.title}>Override Prayer Times</Text>
      <ScrollView>
        {PRAYER_NAMES.map((name) => (
          <View key={name} style={styles.fieldRow}>
            <Text style={styles.label}>{name}</Text>
            <TextInput
              testID={`input-prayer-${name.toLowerCase()}`}
              style={styles.input}
              value={values[name]}
              onChangeText={(text) => handleChange(name, text)}
              placeholder="HH:MM"
              placeholderTextColor="#888"
              keyboardType="numbers-and-punctuation"
            />
            {errors[name] !== undefined && (
              <Text
                testID={`error-prayer-${name.toLowerCase()}`}
                style={styles.error}
              >
                {errors[name]}
              </Text>
            )}
          </View>
        ))}
      </ScrollView>

      <View style={styles.buttonRow}>
        <Pressable
          testID="btn-cancel-override"
          style={styles.cancelButton}
          onPress={onDismiss}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
        <Pressable
          testID="btn-save-override"
          style={styles.saveButton}
          onPress={handleSave}
        >
          <Text style={styles.saveText}>Save</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1A1A2E',
    padding: 24,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '80%',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  fieldRow: {
    marginBottom: 16,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 14,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#2A2A3E',
    color: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  error: {
    color: '#FF6B6B',
    fontSize: 12,
    marginTop: 4,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  cancelButton: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C9A84C',
  },
  cancelText: {
    color: '#C9A84C',
    fontSize: 16,
    fontWeight: 'bold',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#C9A84C',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
