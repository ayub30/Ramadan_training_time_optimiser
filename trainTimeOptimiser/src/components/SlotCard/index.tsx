/**
 * SlotCard — premium info card for a tapped dial slot.
 *
 * Shows quality tier badge, score %, time range, and natural language summary.
 * Colour-coded: green (>=0.75), lime (>=0.55), orange (>=0.38), red (<0.38).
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

interface QualityTier {
  label: string;
  color: string;
  bg: string;
}

function getQualityTier(score: number): QualityTier {
  if (score >= 0.75) return { label: 'PRIME',    color: '#22C55E', bg: 'rgba(34,197,94,0.12)'  };
  if (score >= 0.55) return { label: 'GOOD',     color: '#84CC16', bg: 'rgba(132,204,22,0.12)' };
  if (score >= 0.38) return { label: 'MODERATE', color: '#F97316', bg: 'rgba(249,115,22,0.12)' };
  return               { label: 'POOR',     color: '#EF4444', bg: 'rgba(239,68,68,0.12)'  };
}

function formatTimeRange(hour: number): string {
  const startH = Math.floor(hour);
  const startM = Math.round((hour - startH) * 60);
  const endMinutes = startH * 60 + startM + 30;
  const endH = Math.floor(endMinutes / 60) % 24;
  const endM = endMinutes % 60;
  const fmt = (h: number, m: number) =>
    `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  return `${fmt(startH, startM)} – ${fmt(endH, endM)}`;
}

export default function SlotCard({
  score,
  summary,
  hour,
  onDismiss,
}: SlotCardProps): React.ReactElement {
  const pct = Math.round(score * 100);
  const tier = getQualityTier(score);
  const timeRange = formatTimeRange(hour);

  return (
    <View style={[styles.card, { borderColor: `${tier.color}30` }]}>
      {/* Top row: score + time + close */}
      <View style={styles.topRow}>
        <View style={styles.scoreBlock}>
          <Text testID="slot-score" style={[styles.scoreText, { color: tier.color }]}>
            {`${pct}%`}
          </Text>
          {/* Quality badge */}
          <View style={[styles.badge, { backgroundColor: tier.bg, borderColor: `${tier.color}40` }]}>
            <Text style={[styles.badgeText, { color: tier.color }]}>{tier.label}</Text>
          </View>
        </View>

        <View style={styles.timeBlock}>
          <Text style={styles.timeRange}>{timeRange}</Text>
          <Text style={styles.timeLabel}>training window</Text>
        </View>

        <Pressable
          testID="btn-dismiss"
          onPress={onDismiss}
          style={styles.closeBtn}
          hitSlop={12}
        >
          {/* X icon using text — clean minimal approach */}
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
      </View>

      {/* Divider */}
      <View style={[styles.divider, { backgroundColor: `${tier.color}20` }]} />

      {/* Summary */}
      <Text style={styles.summary}>{summary}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0F0F1E',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 20,
    marginTop: 12,
    borderWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  scoreBlock: {
    alignItems: 'flex-start',
    gap: 4,
  },
  scoreText: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -1,
    lineHeight: 40,
  },
  badge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  timeBlock: {
    flex: 1,
    alignItems: 'flex-start',
    gap: 2,
  },
  timeRange: {
    color: '#CCCCDD',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  timeLabel: {
    color: '#44445A',
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1A1A2E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: '#44445A',
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: 12,
    borderRadius: 1,
  },
  summary: {
    color: '#8888AA',
    fontSize: 13,
    lineHeight: 19,
    letterSpacing: 0.2,
  },
});
