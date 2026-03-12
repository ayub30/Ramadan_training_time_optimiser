/**
 * Time slot generation for the training dial.
 * generateSlots returns exactly 24 Date objects from 06:00 to 17:30
 * at 30-minute intervals, all on the given date.
 */
import dayjs from 'dayjs';

export function generateSlots(date: Date): Date[] {
  const base = dayjs(date).startOf('day');
  return Array.from({ length: 24 }, (_, i) =>
    base.hour(6).minute(i * 30).second(0).millisecond(0).toDate(),
  );
}
