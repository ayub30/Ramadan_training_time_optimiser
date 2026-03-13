/**
 * OnboardingSheet — daily bottom sheet for suhoor and water inputs.
 * Renders a simple View overlay when visible; null otherwise.
 * Validates waterIntake in [0, 5] before calling onSubmit.
 * Ramadan aesthetic: dark background #1A1A2E, gold accent #C9A84C.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
} from 'react-native';

export interface OnboardingSheetProps {
  visible: boolean;
  onSubmit: (inputs: { suhoorCarb: number; waterIntake: number }) => void;
}

const WATER_MIN = 0;
const WATER_MAX = 5;

export default function OnboardingSheet({
  visible,
  onSubmit,
}: OnboardingSheetProps): React.ReactElement | null {
  const [suhoorCarbText, setSuhoorCarbText] = useState('50');
  const [waterIntakeText, setWaterIntakeText] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!visible) {
    return null;
  }

  function handleConfirm(): void {
    const suhoorCarb = parseFloat(suhoorCarbText);
    const waterIntake = parseFloat(waterIntakeText);

    if (
      isNaN(waterIntake) ||
      waterIntake < WATER_MIN ||
      waterIntake > WATER_MAX
    ) {
      setError('Please enter between 0 and 5 litres');
      return;
    }

    setError(null);
    onSubmit({ suhoorCarb, waterIntake });
  }

  return (
    <View testID="onboarding-sheet" style={styles.container}>
      <Text style={styles.title}>Daily Inputs</Text>

      <Text style={styles.label}>Meal Quality (suhoor carb)</Text>
      <TextInput
        testID="input-suhoor-carb"
        style={styles.input}
        value={suhoorCarbText}
        onChangeText={setSuhoorCarbText}
        keyboardType="numeric"
        placeholder="0–100"
        placeholderTextColor="#888"
      />

      <Text style={styles.label}>Water Intake (litres)</Text>
      <TextInput
        testID="input-water-intake"
        style={styles.input}
        value={waterIntakeText}
        onChangeText={(text) => {
          setWaterIntakeText(text);
          setError(null);
        }}
        keyboardType="numeric"
        placeholder="0–5"
        placeholderTextColor="#888"
      />

      {error !== null && (
        <Text testID="error-water-intake" style={styles.error}>
          {error}
        </Text>
      )}

      <Pressable
        testID="btn-confirm"
        style={styles.confirmButton}
        onPress={handleConfirm}
      >
        <Text style={styles.confirmText}>Confirm</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1A1A2E',
    padding: 24,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 14,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#2A2A3E',
    color: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    marginBottom: 16,
  },
  error: {
    color: '#FF6B6B',
    fontSize: 13,
    marginBottom: 12,
  },
  confirmButton: {
    backgroundColor: '#C9A84C',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  confirmText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
