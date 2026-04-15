/**
 * Time slot generation for the training dial.
 * generateSlots returns 48 Date objects covering the full 24h day
 * (00:00 to 23:30) at 30-minute intervals, all on the given date.
 *
 * Covering the full day is critical for Ramadan:
 *   - Pre-Fajr slots (00:00–05:00): post-Taraweeh window
 *   - Morning slots (05:00–09:00): low fasting hours, well-rested
 *   - Afternoon slots (12:00–17:00): peak fasting, hardest to train
 *   - Evening slots (18:00–23:30): post-Iftar recovery window, often best
 */
import dayjs from 'dayjs';

export const SLOT_COUNT = 48;
export const SLOT_START_HOUR = 0;

export function generateSlots(date: Date): Date[] {
  const base = dayjs(date).startOf('day');
  return Array.from({ length: SLOT_COUNT }, (_, i) =>
    base.add(i * 30, 'minute').toDate(),
  );
}
