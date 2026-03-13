/**
 * SVG dial geometry helpers.
 * polarToCartesian: converts polar coordinates to Cartesian (0° = right, 90° = down).
 * arcPath: generates an SVG arc path string for a clock-face dial.
 *
 * Note: polarToCartesian uses standard math angles (0° = east, 90° = south).
 * arcPath subtracts 90° so that 0° maps to 12 o'clock (top of dial).
 */

export function polarToCartesian(
  cx: number,
  cy: number,
  r: number,
  angleDeg: number,
): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

export function arcPath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
): string {
  const start = polarToCartesian(cx, cy, r, startDeg - 90);
  const end = polarToCartesian(cx, cy, r, endDeg - 90);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}
