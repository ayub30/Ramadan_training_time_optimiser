/**
 * SlotCard — summary card for a tapped dial slot.
 * Displays score as percentage, natural language summary, and formatted hour.
 * Colour-coded: green (>=0.7), amber (0.4–0.69), red (<0.4).
 * Pure component — no side effects.
 */
import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';

export interface SlotCardProps {
  score: number;
  summary: string;
  hour: number;
  onDismiss: () => void;
}

function accentColor(score: number): string {
  if (score >= 0.7) return '#4CAF50';
  if (score >= 0.4) return '#FFA726';
  return '#EF5350';
}

function formatHour(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export default function SlotCard({
  score,
  summary,
  hour,
  onDismiss,
}: SlotCardProps): React.ReactElement {
  const pct = Math.round(score * 100);
  const accent = accentColor(score);

  return (
    <View style={[styles.card, { borderLeftColor: accent, borderLeftWidth: 4 }]}>
      <View style={styles.header}>
        <Text testID="slot-score" style={[styles.score, { color: accent }]}>
          {`${pct}%`}
        </Text>
        <Text style={styles.time}>{formatHour(hour)}</Text>
        <Pressable testID="btn-dismiss" onPress={onDismiss} style={styles.dismissButton}>
          <Text style={styles.dismissText}>×</Text>
        </Pressable>
      </View>
      <Text style={styles.summary}>{summary}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1A1A2E',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 12,
  },
  score: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  time: {
    color: '#CCCCCC',
    fontSize: 18,
    flex: 1,
  },
  dismissButton: {
    padding: 4,
  },
  dismissText: {
    color: '#CCCCCC',
    fontSize: 24,
    lineHeight: 24,
  },
  summary: {
    color: '#DDDDDD',
    fontSize: 14,
    lineHeight: 20,
  },
});
