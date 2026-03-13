/**
 * Score-to-colour mapping for the SunDial segments.
 * REQ-U3: colour-coded workout quality indication.
 */

export function getDialColor(score: number): string {
  if (score >= 0.7) return '#4CAF50'; // green
  if (score >= 0.4) return '#FFC107'; // amber
  return '#F44336';                   // red
}
