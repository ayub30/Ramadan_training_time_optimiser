/**
 * Hydration utility for estimating water consumed in the last 4 hours.
 * Linear decay from Maghrib: water_last_4h = waterIntake * min(4, T) / max(fastingHours, 4)
 * Result is clamped to [0, waterIntake].
 */

export function interpolateWaterLast4h(
  waterIntake: number,
  slot: Date,
  prayerTimes: { Maghrib: string; Fajr: string },
): number {
  const maghribMin = parseTimeToMinutes(prayerTimes.Maghrib);
  const slotMin = slot.getHours() * 60 + slot.getMinutes();
  const fajrMin = parseTimeToMinutes(prayerTimes.Fajr);
  const fastingHours = Math.max((fajrMin + 1440 - maghribMin) % 1440, 1) / 60;
  const hoursAfterMaghrib = ((slotMin - maghribMin + 1440) % 1440) / 60;
  const ratio = Math.min(4, hoursAfterMaghrib) / Math.max(fastingHours, 4);
  return Math.min(waterIntake, Math.max(0, waterIntake * ratio));
}

function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}
