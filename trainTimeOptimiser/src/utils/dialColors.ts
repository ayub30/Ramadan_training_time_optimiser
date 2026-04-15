/**
 * Score-to-colour mapping for the SunDial segments.
 * 5-tier colour scale: vibrant green → lime → orange → red → dim purple-grey.
 * REQ-U3: colour-coded workout quality indication.
 */

export function getDialColor(score: number): string {
  if (score >= 0.75) return '#22C55E'; // vibrant green — prime
  if (score >= 0.55) return '#84CC16'; // lime — good
  if (score >= 0.38) return '#F97316'; // energy orange — moderate
  if (score >= 0.2)  return '#EF4444'; // red — poor
  return '#252540';                    // dim purple-grey — empty/no data
}
